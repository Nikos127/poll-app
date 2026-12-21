import { Routes } from '@angular/router';
import { Home } from './home/home';
import { SurveyCreate } from './survey-create/survey-create';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'survey-create', component: SurveyCreate },
];
