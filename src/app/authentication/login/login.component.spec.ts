import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';

import { LoginComponent } from './login.component';
import { AuthenticationService } from '../../shared/services/authentication.service';
import { AuthResponse } from '../../shared/models/Auth/AuthResponse';
import { AuthenticationModule } from '../authentication.module';

describe('LoginComponent', () => {
	let fixture: ComponentFixture<LoginComponent>;
	let component: LoginComponent;
	let loginResponse: Subject<AuthResponse>;
	let auth: { login: ReturnType<typeof vi.fn>; setDetails: ReturnType<typeof vi.fn> };
	let navigate: ReturnType<typeof vi.spyOn>;

	beforeEach(async () => {
		loginResponse = new Subject<AuthResponse>();
		auth = { login: vi.fn(() => loginResponse), setDetails: vi.fn() };

		await TestBed.configureTestingModule({
			imports: [AuthenticationModule],
			providers: [{ provide: AuthenticationService, useValue: auth }],
		}).compileComponents();

		navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

		fixture = TestBed.createComponent(LoginComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	const el = () => fixture.nativeElement as HTMLElement;
	const submitButton = () => el().querySelector<HTMLButtonElement>('button[type="submit"]')!;

	function fill(username: string, password: string) {
		component.loginForm.setValue({ username, password });
		component.loginForm.markAllAsTouched();
		fixture.detectChanges();
	}

	it('clears any previous session when opened', () => {
		localStorage.setItem('token', 'old');

		component.ngOnInit();

		expect(localStorage.getItem('token')).toBeNull();
	});

	it('disables sign in until a valid email and password are entered', () => {
		expect(submitButton().disabled).toBe(true);

		fill('not-an-email', 'secret');
		expect(submitButton().disabled).toBe(true);
		expect(el().textContent).toContain('Please enter a valid email address.');

		fill('me@example.com', '');
		expect(submitButton().disabled).toBe(true);
		expect(el().textContent).toContain('Password is required.');

		fill('me@example.com', 'secret');
		expect(submitButton().disabled).toBe(false);
	});

	it('stores the session and goes to the library after a successful login', () => {
		fill('me@example.com', 'secret');

		component.onSubmit();
		expect(auth.login).toHaveBeenCalledWith({ username: 'me@example.com', password: 'secret' });
		expect(component.canSubmit).toBe(false); // loading

		loginResponse.next({ userId: 'user-1', token: 'token' });

		expect(auth.setDetails).toHaveBeenCalledWith({ userId: 'user-1', token: 'token' });
		expect(navigate).toHaveBeenCalledWith(['/dashboard/library']);
		expect(component.loginLoading).toBe(false);
	});

	it('shows an error and allows a retry when login fails', () => {
		fill('me@example.com', 'wrong');

		component.onSubmit();
		loginResponse.error(new Error('401'));
		fixture.detectChanges();

		expect(auth.setDetails).not.toHaveBeenCalled();
		expect(navigate).not.toHaveBeenCalled();
		expect(el().textContent).toContain('Incorrect username or password. Please try again.');
		expect(submitButton().disabled).toBe(false);
	});
});
