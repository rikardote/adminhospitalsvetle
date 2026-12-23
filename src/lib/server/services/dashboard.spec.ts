import { describe, expect, it } from 'vitest';
import { computeHospitalTrafficLight } from './dashboard';

describe('Semáforo operativo objetivo por hospital', () => {
	it('marca rojo cuando hay casos críticos activos o compromisos vencidos', () => {
		expect(
			computeHospitalTrafficLight({
				criticalActive: 1,
				highActive: 0,
				overdueCommitments: 0,
				dueSoonCommitments: 0,
				daysSinceLastUpdate: 1
			})
		).toBe('rojo');

		expect(
			computeHospitalTrafficLight({
				criticalActive: 0,
				highActive: 0,
				overdueCommitments: 2,
				dueSoonCommitments: 0,
				daysSinceLastUpdate: 0
			})
		).toBe('rojo');
	});

	it('marca amarillo cuando hay riesgo alto, próximos a vencer o más de 7 días sin actualización', () => {
		expect(
			computeHospitalTrafficLight({
				criticalActive: 0,
				highActive: 1,
				overdueCommitments: 0,
				dueSoonCommitments: 0,
				daysSinceLastUpdate: 2
			})
		).toBe('amarillo');

		expect(
			computeHospitalTrafficLight({
				criticalActive: 0,
				highActive: 0,
				overdueCommitments: 0,
				dueSoonCommitments: 0,
				daysSinceLastUpdate: 9
			})
		).toBe('amarillo');
	});

	it('marca verde cuando todos los indicadores están al corriente', () => {
		expect(
			computeHospitalTrafficLight({
				criticalActive: 0,
				highActive: 0,
				overdueCommitments: 0,
				dueSoonCommitments: 0,
				daysSinceLastUpdate: 3
			})
		).toBe('verde');
	});
});
