import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';

import { NaismithComponent } from './naismith.component';
import { NaismithService } from '../../services/naismith.service';
import { MapboxService } from '../../services/mapbox.service';
import { Mountain } from '../../models/Mountains/Mountain';
import { SharedModule } from '../../shared.module';

function mountain(overrides: Partial<Mountain> = {}): Mountain {
	return {
		_id: 'm1',
		name: 'Ben Nevis',
		category: ['Munro'],
		country: 'Scotland',
		meaning: '',
		height: 1345,
		latitude: 56.7969,
		longitude: -5.0036,
		region: 'Lochaber',
		imageUrl: '',
		status: '',
		trailheadLatitude: 56.8113,
		trailheadLongitude: -5.0726,
		...overrides,
	};
}

describe('NaismithComponent', () => {
	let fixture: ComponentFixture<NaismithComponent>;
	let component: NaismithComponent;
	let naismith: NaismithService;
	let getWalkDistance: ReturnType<typeof vi.fn>;

	beforeEach(async () => {
		getWalkDistance = vi.fn();

		await TestBed.configureTestingModule({
			imports: [SharedModule],
			providers: [
				provideHttpClient(),
				provideHttpClientTesting(),
				{ provide: MapboxService, useValue: { getWalkDistance } },
			],
		}).compileComponents();

		naismith = TestBed.inject(NaismithService);
		fixture = TestBed.createComponent(NaismithComponent);
		component = fixture.componentInstance;
	});

	const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

	function render(m: Mountain) {
		fixture.componentRef.setInput('mountain', m);
		fixture.detectChanges();
	}

	it('shows the walk time estimate from the trailhead to the summit', () => {
		vi.spyOn(naismith, 'getTrailheadElevation').mockReturnValue(of(20.6));
		getWalkDistance.mockReturnValue(of({ distanceMeters: 8740 }));

		render(mountain());

		expect(naismith.getTrailheadElevation).toHaveBeenCalledWith(56.8113, -5.0726);
		expect(getWalkDistance).toHaveBeenCalledWith(
			{ latitude: 56.8113, longitude: -5.0726 },
			{ latitude: 56.7969, longitude: -5.0036 }
		);
		expect(component.state).toBe('success');
		expect(component.userElevation).toBe(21);
		expect(component.distanceKm).toBe(8.7);
		expect(component.ascent).toBe(1324);

		// 8.7 km / 5 = 1.74h, 1324 m / 600 = 2.207h → 3h 57m
		expect(text()).toContain('8.7 km');
		expect(text()).toContain('+1324m');
		expect(text()).toContain('3h 57m');
		expect(text()).toContain('1h 44m');
		expect(text()).toContain('2h 12m');
	});

	it('never shows a negative ascent when the trailhead is above the summit height', () => {
		vi.spyOn(naismith, 'getTrailheadElevation').mockReturnValue(of(1500));
		getWalkDistance.mockReturnValue(of({ distanceMeters: 5000 }));

		render(mountain());

		expect(component.ascent).toBe(0);
		expect(component.result?.climbingHours).toBe(0);
		expect(component.result?.label).toBe('1h');
	});

	it('explains when the mountain has no trailhead', () => {
		const spy = vi.spyOn(naismith, 'getTrailheadElevation');

		render(mountain({ trailheadLatitude: undefined, trailheadLongitude: undefined }));

		expect(component.state).toBe('no-trailhead');
		expect(spy).not.toHaveBeenCalled();
		expect(getWalkDistance).not.toHaveBeenCalled();
		expect(text()).toContain('No trailhead set');
	});

	it('shows an error when the walk distance lookup fails', () => {
		vi.spyOn(naismith, 'getTrailheadElevation').mockReturnValue(of(20));
		getWalkDistance.mockReturnValue(throwError(() => new Error('Mapbox down')));

		render(mountain());

		expect(component.state).toBe('error');
		expect(text()).toContain('Could not calculate the walk distance.');
	});

	it('emits close when the backdrop is clicked, but not when the card is clicked', () => {
		render(mountain({ trailheadLatitude: undefined }));
		const closed = vi.fn();
		component.close.subscribe(closed);
		const backdrop = fixture.nativeElement.firstElementChild as HTMLElement;
		const card = backdrop.firstElementChild as HTMLElement;

		card.click();
		expect(closed).not.toHaveBeenCalled();

		backdrop.click();
		expect(closed).toHaveBeenCalledTimes(1);
	});
});
