import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { eq } from 'drizzle-orm';
import { hash } from '@node-rs/argon2';
import * as schema from './schema';

const DATABASE_URL = process.env.DATABASE_URL ?? './local.db';
const sqlite = new Database(DATABASE_URL);
sqlite.pragma('foreign_keys = ON');
const db = drizzle(sqlite, { schema });

const PERMISSIONS = [
	{ key: 'hospitals:manage', description: 'Crear, editar y activar/desactivar hospitales' },
	{ key: 'hospitals:read_all', description: 'Consultar información consolidada de todos los hospitales' },
	{ key: 'users:manage', description: 'Administrar usuarios, roles y adscripciones' },
	{ key: 'catalogs:manage', description: 'Administrar categorías, áreas y tipos' },
	{ key: 'audit:read', description: 'Consultar bitácora de auditoría' },
	{ key: 'incidents:read', description: 'Consultar incidencias' },
	{ key: 'incidents:create', description: 'Registrar incidencias' },
	{ key: 'incidents:update', description: 'Agregar seguimientos a incidencias' },
	{ key: 'commitments:read', description: 'Consultar compromisos' },
	{ key: 'commitments:create_downward', description: 'Emitir compromisos descendentes' },
	{ key: 'commitments:create_upward', description: 'Solicitar apoyo (compromiso ascendente)' },
	{ key: 'messages:send', description: 'Enviar y recibir mensajes' },
	{ key: 'messages:create_group', description: 'Crear grupos institucionales' }
];

const ROLES = [
	{
		slug: 'administrador',
		name: 'Administrador Central',
		description: 'Acceso institucional completo a todos los hospitales',
		isSystem: true,
		perms: PERMISSIONS.map((p) => p.key)
	},
	{
		slug: 'subdirector',
		name: 'Subdirector Hospitalario',
		description: 'Operación y seguimiento limitado al hospital asignado',
		isSystem: true,
		perms: [
			'incidents:read',
			'incidents:create',
			'incidents:update',
			'commitments:read',
			'commitments:create_upward',
			'messages:send'
		]
	},
	{
		slug: 'colaborador',
		name: 'Colaborador',
		description: 'Captura y seguimiento limitado al hospital asignado',
		isSystem: true,
		perms: ['incidents:read', 'incidents:create', 'incidents:update', 'commitments:read']
	},
	{
		slug: 'consulta',
		name: 'Consulta',
		description: 'Solo lectura según alcance asignado',
		isSystem: true,
		perms: ['incidents:read', 'commitments:read']
	}
];

const INITIAL_HOSPITALS = [
	{ code: 'HG5', name: 'Hospital General 5 (HG 5)', location: 'Por confirmar' },
	{ code: 'FRAY', name: 'Hospital FRAY', location: 'Por confirmar' },
	{ code: 'CHENSENADA', name: 'Hospital CHENSENADA', location: 'Ensenada' }
];

const INITIAL_CATEGORIES = [
	'Infraestructura y mantenimiento',
	'Equipo médico y biomédico',
	'Servicios críticos',
	'Servicios integrales',
	'Servicios subrogados',
	'Recursos humanos',
	'Abasto',
	'Finanzas',
	'Riesgos operativos'
];

const INITIAL_AREAS = [
	'Dirección Médica',
	'Subdirección Administrativa',
	'Ingeniería Biomédica',
	'Conservación y Mantenimiento',
	'Recursos Humanos',
	'Abasto y Farmacia',
	'Finanzas y Presupuesto'
];

const INITIAL_INCIDENT_TYPES = [
	'Falla de equipo',
	'Desabasto',
	'Infraestructura',
	'Riesgo operativo',
	'Solicitud de apoyo'
];

async function main() {
	console.log('Ejecutando seed inicial en SQLite...');

	for (const p of PERMISSIONS) {
		await db
			.insert(schema.permissions)
			.values(p)
			.onConflictDoUpdate({
				target: schema.permissions.key,
				set: { description: p.description }
			});
	}

	const allPerms = await db.select().from(schema.permissions);
	const permByKey = new Map(allPerms.map((p) => [p.key, p.id]));

	for (const r of ROLES) {
		await db
			.insert(schema.roles)
			.values({
				slug: r.slug,
				name: r.name,
				description: r.description,
				isSystem: r.isSystem
			})
			.onConflictDoUpdate({
				target: schema.roles.slug,
				set: { name: r.name, description: r.description }
			});

		const [roleRow] = await db
			.select()
			.from(schema.roles)
			.where(eq(schema.roles.slug, r.slug))
			.limit(1);

		if (roleRow) {
			for (const permKey of r.perms) {
				const permId = permByKey.get(permKey);
				if (permId) {
					await db
						.insert(schema.rolePermissions)
						.values({ roleId: roleRow.id, permissionId: permId })
						.onConflictDoNothing();
				}
			}
		}
	}

	for (const h of INITIAL_HOSPITALS) {
		await db
			.insert(schema.hospitals)
			.values(h)
			.onConflictDoUpdate({
				target: schema.hospitals.code,
				set: { name: h.name }
			});
	}

	for (let i = 0; i < INITIAL_CATEGORIES.length; i++) {
		const name = INITIAL_CATEGORIES[i];
		const [existing] = await db
			.select({ id: schema.categories.id })
			.from(schema.categories)
			.where(eq(schema.categories.name, name))
			.limit(1);
		if (!existing) {
			await db.insert(schema.categories).values({ name, sortOrder: i + 1 });
		}
	}

	for (const name of INITIAL_AREAS) {
		await db.insert(schema.responsibleAreas).values({ name }).onConflictDoNothing();
	}

	for (const name of INITIAL_INCIDENT_TYPES) {
		const [existing] = await db
			.select({ id: schema.incidentTypes.id })
			.from(schema.incidentTypes)
			.where(eq(schema.incidentTypes.name, name))
			.limit(1);
		if (!existing) {
			await db.insert(schema.incidentTypes).values({ name });
		}
	}

	const [adminRole] = await db
		.select()
		.from(schema.roles)
		.where(eq(schema.roles.slug, 'administrador'))
		.limit(1);
	const [subRole] = await db
		.select()
		.from(schema.roles)
		.where(eq(schema.roles.slug, 'subdirector'))
		.limit(1);
	const [hg5] = await db
		.select()
		.from(schema.hospitals)
		.where(eq(schema.hospitals.code, 'HG5'))
		.limit(1);

	const defaultPassHash = await hash('AdminHosp2026!', {
		memoryCost: 19456,
		timeCost: 2,
		outputLen: 32,
		parallelism: 1
	});

	if (adminRole) {
		await db
			.insert(schema.users)
			.values({
				email: 'admin@institucion.local',
				passwordHash: defaultPassHash,
				fullName: 'Administrador Central',
				position: 'Administración Central',
				roleId: adminRole.id,
				hospitalId: null
			})
			.onConflictDoUpdate({
				target: schema.users.email,
				set: { fullName: 'Administrador Central' }
			});
	}

	if (subRole && hg5) {
		await db
			.insert(schema.users)
			.values({
				email: 'subdirector.hg5@institucion.local',
				passwordHash: defaultPassHash,
				fullName: 'Subdirector HG 5',
				position: 'Subdirector Hospitalario',
				roleId: subRole.id,
				hospitalId: hg5.id
			})
			.onConflictDoUpdate({
				target: schema.users.email,
				set: { fullName: 'Subdirector HG 5' }
			});
	}

	console.log('Seed SQLite completado.');
	sqlite.close();
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
