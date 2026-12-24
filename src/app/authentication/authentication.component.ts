import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
	selector: 'app-authentication',
	templateUrl: './authentication.component.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	standalone: false,
})
export class AuthenticationComponent {
	mode: 'login' | 'register' = 'login';
}

