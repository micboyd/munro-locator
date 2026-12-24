import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { AuthGuard } from './authentication.guard';
import { AuthenticationService } from '../services/authentication.service';

describe('AuthGuard', () => {
	let guard: AuthGuard;
	let isAuthenticated: ReturnType<typeof vi.fn>;
	let navigate: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		isAuthenticated = vi.fn();
		navigate = vi.fn();

		TestBed.configureTestingModule({
			providers: [
				{ provide: AuthenticationService, useValue: { isAuthenticated } },
				{ provide: Router, useValue: { navigate } },
			],
		});
		guard = TestBed.inject(AuthGuard);
	});

	it('allows access when the user is authenticated', () => {
		isAuthenticated.mockReturnValue(true);

		expect(guard.canActivate()).toBe(true);
		expect(navigate).not.toHaveBeenCalled();
	});

	it('blocks access and redirects to /login when the user is not authenticated', () => {
		isAuthenticated.mockReturnValue(false);

		expect(guard.canActivate()).toBe(false);
		expect(navigate).toHaveBeenCalledWith(['/login']);
	});
});
