import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { AuthenticationModule } from './authentication/authentication.module';
import { BrowserModule } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { DashboardModule } from './dashboard/dashboard.module';
import { NgModule } from '@angular/core';
import { SharedModule } from './shared/shared.module';
import { provideHttpClient, withXhr } from '@angular/common/http';

@NgModule({
	declarations: [AppComponent],
	imports: [BrowserModule, AppRoutingModule, AuthenticationModule, DashboardModule, CommonModule, SharedModule],
	providers: [provideHttpClient(withXhr())],
	bootstrap: [AppComponent],
})
export class AppModule {}

