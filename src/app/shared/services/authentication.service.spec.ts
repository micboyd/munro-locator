import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { AuthenticationService } from './authentication.service';
import { environment } from '../../../environments/environment';

/** Builds an unsigned JWT; jwtDecode only decodes, it does not verify the signature. */
function fakeJwt(payload: object): string {
	const encode = (obj: object) => btoa(JSON.stringify(obj)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
	return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

describe('AuthenticationService', () => {
	const authUrl = `${environment.baseApiUrl}/auth`;
	let service: AuthenticationService;
	let http: HttpTestingController;

	beforeEach(() => {
		localStorage.clear();
		TestBed.configureTestingModule({
			providers: [provideHttpClient(), provideHttpClientTesting()],
		});
		service = TestBed.inject(AuthenticationService);
		http = TestBed.inject(HttpTestingController);
	});

	afterEach(() => {
		http.verify();
		localStorage.clear();
	});

	describe('stored details', () => {
		it('saves the user id and token to localStorage', () => {
			service.setDetails({ userId: 'user-1', token: 'abc.def.ghi' });

			expect(localStorage.getItem('userId')).toBe('user-1');
			expect(localStorage.getItem('token')).toBe('abc.def.ghi');
			expect(service.userId).toBe('user-1');
			expect(service.token).toBe('abc.def.ghi');
		});

		it('returns null when nothing is stored', () => {
			expect(service.userId).toBeNull();
			expect(service.token).toBeNull();
		});

		it('clears stored details', () => {
			service.setDetails({ userId: 'user-1', token: 'abc.def.ghi' });

			service.clearDetails();

			expect(service.userId).toBeNull();
			expect(service.token).toBeNull();
		});
	});

	describe('isTokenExpired', () => {
		it('is false for a token that expires in the future', () => {
			expect(service.isTokenExpired(fakeJwt({ exp: nowSeconds() + 3600 }))).toBe(false);
		});

		it('is true for a token that has already expired', () => {
			expect(service.isTokenExpired(fakeJwt({ exp: nowSeconds() - 60 }))).toBe(true);
		});

		it('is true for a token that cannot be decoded', () => {
			expect(service.isTokenExpired('not-a-jwt')).toBe(true);
		});
	});

	describe('isAuthenticated', () => {
		it('is false with no stored token', () => {
			expect(service.isAuthenticated()).toBe(false);
		});

		it('is true with a valid stored token', () => {
			service.setDetails({ userId: 'user-1', token: fakeJwt({ exp: nowSeconds() + 3600 }) });

			expect(service.isAuthenticated()).toBe(true);
		});

		it('is false with an expired stored token', () => {
			service.setDetails({ userId: 'user-1', token: fakeJwt({ exp: nowSeconds() - 60 }) });

			expect(service.isAuthenticated()).toBe(false);
		});
	});

	describe('API calls', () => {
		it('logs in by posting credentials', () => {
			const response = { userId: 'user-1', token: 'token' };
			let result: unknown;

			service.login({ username: 'me@example.com', password: 'secret' }).subscribe(r => (result = r));

			const req = http.expectOne(`${authUrl}/login`);
			expect(req.request.method).toBe('POST');
			expect(req.request.body).toEqual({ username: 'me@example.com', password: 'secret' });
			req.flush(response);

			expect(result).toEqual(response);
		});

		it('registers by posting credentials', () => {
			service.register({ username: 'me@example.com', password: 'secret' }).subscribe();

			const req = http.expectOne(`${authUrl}/register`);
			expect(req.request.method).toBe('POST');
			expect(req.request.body).toEqual({ username: 'me@example.com', password: 'secret' });
			req.flush({ message: 'ok' });
		});

		it('URL-encodes the email confirmation token', () => {
			service.confirmEmail('a/b+c').subscribe();

			const req = http.expectOne(`${authUrl}/confirm/a%2Fb%2Bc`);
			expect(req.request.method).toBe('GET');
			req.flush({ message: 'confirmed' });
		});
	});
});
