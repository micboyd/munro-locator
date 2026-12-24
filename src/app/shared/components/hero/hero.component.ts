import { Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';

@Component({
	selector: 'app-hero',
	templateUrl: './hero.component.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	standalone: false,
})
export class HeroComponent implements OnInit {

    @Input()
    heroTitle = '';

    @Input()
    heroSubtitle = '';

	constructor() {}

	ngOnInit() {}
}

