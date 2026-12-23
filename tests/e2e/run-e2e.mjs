import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:5173';

async function login(page, email, password) {
	await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
	await page.fill('input[name="email"]', email);
	await page.fill('input[name="password"]', password);
	await Promise.all([page.waitForURL('**/dashboard'), page.click('button[type="submit"]')]);
}

async function main() {
	const browser = await chromium.launch({
		executablePath: '/usr/bin/chromium',
		headless: true
	});

	try {
		const context = await browser.newContext({ viewport: { width: 1366, height: 850 } });
		const page = await context.newPage();

		// 1. Login Subdirector HG5 y verificar /perfil
		await login(page, 'subdirector.hg5@institucion.local', 'AdminHosp2026!');
		await page.goto(`${BASE_URL}/perfil`, { waitUntil: 'networkidle' });
		assert.match(await page.textContent('h1'), /Mi Perfil/);
		console.log('✓ 1. Login hospital y /perfil OK');

		// 2. Bloqueo de rutas administrativas para rol hospitalario
		const adminRes = await page.goto(`${BASE_URL}/admin/hospitals`, { waitUntil: 'networkidle' });
		assert.equal(adminRes?.status(), 403);
		console.log('✓ 2. Aislamiento de rutas /admin/* (403) OK');

		// 3. Crear categoría al vuelo + incidencia con slug + subir evidencia
		await page.goto(`${BASE_URL}/incidencias`, { waitUntil: 'networkidle' });
		await page.click('button:has-text("Nueva incidencia")');
		await page.click('button:has-text("+ Nueva")');
		const catName = `Cat E2E ${Date.now()}`;
		await page.fill('input[placeholder="Nombre de categoría..."]', catName);
		await page.click('button:has-text("Crear")');
		await page.waitForTimeout(400);

		await page.selectOption('select[name="incidentTypeId"]', { index: 1 });
		await page.fill('input[name="title"]', 'Prueba E2E Equipo Quirófano');
		await page.fill('textarea[name="description"]', 'Verificación automática E2E.');
		await Promise.all([
			page.waitForURL('**/incidencias/**'),
			page.click('button:has-text("Registrar incidencia")')
		]);
		const incidentUrl = page.url();
		assert.ok(!/\/incidencias\/\d+$/.test(incidentUrl), 'La URL debe usar slug y no ID numérico');

		// Antes de revisión administrativa, el hospital puede eliminar
		assert.ok(await page.locator('button:has-text("Eliminar")').isVisible());

		const png1x1 = Buffer.from(
			'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
			'base64'
		);
		await page.setInputFiles('input[name="file"]', {
			name: 'e2e_evidencia.png',
			mimeType: 'image/png',
			buffer: png1x1
		});
		await page.click('button:has-text("Subir evidencia")');
		await page.locator('text=e2e_evidencia.png').waitFor({ state: 'visible' });
		console.log('✓ 3. Categoría al vuelo, slug en URL y evidencia privada OK');

		// 4. Chat sin IDs en URL
		await page.goto(`${BASE_URL}/mensajes`, { waitUntil: 'networkidle' });
		assert.equal(new URL(page.url()).search, '');
		console.log('✓ 4. Chat en una página con URL limpia OK');

		// 5. Admin revisa incidencia y ve evidencia (marca adminViewedAt y bloquea cierre hospital)
		await page.click('button:has-text("Cerrar sesión")');
		await page.waitForURL('**/login');
		await login(page, 'admin@institucion.local', 'AdminHosp2026!');

		await page.goto(incidentUrl, { waitUntil: 'networkidle' });
		await page.click('button:has-text("Vista previa")');
		await page.waitForSelector('[role="dialog"]');
		await page.click('button[aria-label="Cerrar vista previa"]');

		await page.click('button:has-text("Marcar como revisada")');
		await page.getByText('Incidencia revisada por administración central.').waitFor({ state: 'visible' });
		await page.reload({ waitUntil: 'networkidle' });
		await page.locator('text=Visto por admin').waitFor({ state: 'visible' });
		console.log('✓ 5. Revisión administrativa e indicador "Visto por admin" OK');

		// 6. Volver como hospital y confirmar que ya NO puede eliminar ni cerrar
		await page.click('button:has-text("Cerrar sesión")');
		await page.waitForURL('**/login');
		await login(page, 'subdirector.hg5@institucion.local', 'AdminHosp2026!');
		await page.goto(incidentUrl, { waitUntil: 'networkidle' });
		assert.equal(await page.locator('button:has-text("Eliminar")').count(), 0);
		assert.ok(await page.getByText('Revisada por administración', { exact: true }).isVisible());
		console.log('✓ 6. Bloqueo de cierre/borrado para hospital tras revisión OK');

		// Limpieza: Admin elimina la incidencia de prueba E2E para no ensuciar la BD
		await page.click('button:has-text("Cerrar sesión")');
		await page.waitForURL('**/login');
		await login(page, 'admin@institucion.local', 'AdminHosp2026!');
		await page.goto(incidentUrl, { waitUntil: 'networkidle' });
		await Promise.all([
			page.waitForURL('**/incidencias'),
			page.click('button:has-text("Eliminar")')
		]);
		console.log('✓ Limpieza E2E completada. Todas las pruebas E2E pasaron.');
	} finally {
		await browser.close();
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
