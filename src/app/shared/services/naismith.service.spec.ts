import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';

import { NaismithService } from './naismith.service';

describe('NaismithService', () => {
	let service: NaismithService;
	let http: HttpTestingController;

	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [provideHttpClient(), provideHttpClientTesting()],
		});
		service = TestBed.inject(NaismithService);
		http = TestBed.inject(HttpTestingController);
	});

	afterEach(() => {
		http.verify();
		vi.unstubAllGlobals();
	});

	describe('calculate', () => {
		it('allows 1 hour per 5 km walked', () => {
			const result = service.calculate(10, 0);

			expect(result.walkingHours).toBe(2);
			expect(result.climbingHours).toBe(0);
			expect(result.totalHours).toBe(2);
		});

		it('adds 1 hour per 600 m of ascent', () => {
			const result = service.calculate(0, 900);

			expect(result.climbingHours).toBe(1.5);
			expect(result.totalHours).toBe(1.5);
		});

		it('combines walking and climbing time into a total and label', () => {
			// 12 km = 2.4h, 1050 m = 1.75h, total 4.15h
			const result = service.calculate(12, 1050, 150);

			expect(result).toEqual({
				distanceKm: 12,
				ascentM: 1050,
				userElevationM: 150,
				walkingHours: 2.4,
				climbingHours: 1.75,
				totalHours: expect.closeTo(4.15, 10),
				label: '4h 9m',
			});
		});

		it('defaults the starting elevation to 0', () => {
			expect(service.calculate(5, 0).userElevationM).toBe(0);
		});
	});

	describe('formatHours', () => {
		it.each([
			[0, '0 min'],
			[0.5, '30 min'],
			[1, '1h'],
			[1.25, '1h 15m'],
			[3.5, '3h 30m'],
			[6.01, '6h 1m'],
		])('formats %d hours as "%s"', (hours, expected) => {
			expect(service.formatHours(hours)).toBe(expected);
		});

		it('carries into the next hour when minutes round up to 60', () => {
			expect(service.formatHours(1.999)).toBe('2h');
			expect(service.formatHours(0.9999)).toBe('1h');
		});
	});

	describe('getTrailheadElevation', () => {
		it('requests the elevation from Open-Meteo using 6 decimal places', async () => {
			const result = firstValueFrom(service.getTrailheadElevation(56.7969, -5.0036));

			const req = http.expectOne(
				'https://api.open-meteo.com/v1/elevation?latitude=56.796900&longitude=-5.003600'
			);
			expect(req.request.method).toBe('GET');
			req.flush({ elevation: [42.5] });

			expect(await result).toBe(42.5);
		});
	});

	describe('getUserElevation', () => {
		it('looks up the elevation at the user’s current position', async () => {
			vi.stubGlobal('navigator', {
				geolocation: {
					getCurrentPosition: (success: PositionCallback) =>
						success({ coords: { latitude: 57.1, longitude: -4.2 } } as GeolocationPosition),
				},
			});

			const result = firstValueFrom(service.getUserElevation());
			await Promise.resolve();

			http.expectOne(req => req.url.includes('latitude=57.100000&longitude=-4.200000')).flush({
				elevation: [310],
			});

			expect(await result).toBe(310);
		});

		it('errors when geolocation is not supported', async () => {
			vi.stubGlobal('navigator', {});

			await expect(firstValueFrom(service.getUserElevation())).rejects.toThrow(
				'Geolocation not supported'
			);
		});

		it('errors when the user denies location access', async () => {
			const denied = { code: 1, message: 'User denied Geolocation' };
			vi.stubGlobal('navigator', {
				geolocation: {
					getCurrentPosition: (_: PositionCallback, error: PositionErrorCallback) =>
						error(denied as GeolocationPositionError),
				},
			});

			await expect(firstValueFrom(service.getUserElevation())).rejects.toBe(denied);
		});
	});
});
