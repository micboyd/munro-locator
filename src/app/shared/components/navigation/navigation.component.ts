import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ProfileService } from '../../../dashboard/profile/profile.service';
import { UserProfile } from '../../models/Profile/UserProfile';

@Component({
	selector: 'app-navigation',
	templateUrl: 'navigation.component.html',
	changeDetection: ChangeDetectionStrategy.Eager,
	standalone: false,
})
export class NavigationComponent {

    private _profileLoading: boolean = false;
    private _profile: UserProfile = null;
    mobileOpen = false;

    get profileLoading() {
        return this._profileLoading;
    }

    get profile() {
        return this._profile;
    }

    constructor(private profileService: ProfileService) {
        this.loadProfile();
    }

    loadProfile() {
        this._profileLoading = true;
        this.profileService.getProfileByUserId().subscribe({
            next: (profile) => {
                this._profile = profile;
                this._profileLoading = false;
            },
            error: () => {
                this._profileLoading = false;
            }
        });
    }

    toggleMobile(): void {
        this.mobileOpen = !this.mobileOpen;
    }

    closeMobile(): void {
        this.mobileOpen = false;
    }
}

