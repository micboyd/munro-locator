import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
	selector: 'app-container',
	templateUrl: 'container.component.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	standalone: false,
})
export class ContainerComponent {
}

