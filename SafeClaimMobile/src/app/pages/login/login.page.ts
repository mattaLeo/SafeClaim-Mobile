import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent, IonHeader, IonToolbar, IonTitle,
  IonCard, IonCardContent,
  IonItem, IonLabel, IonInput, IonButton, IonSpinner, IonText, IonIcon
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { shieldCheckmarkOutline, personOutline, lockClosedOutline } from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    FormsModule,
    IonContent, IonHeader, IonToolbar, IonTitle,
    IonCard, IonCardContent,
    IonItem, IonLabel, IonInput, IonButton, IonSpinner, IonText, IonIcon
  ],
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss']
})
export class LoginPage {
  email    = '';
  password = '';
  loading  = false;
  error    = '';

  constructor(private auth: AuthService, private router: Router) {
    addIcons({ shieldCheckmarkOutline, personOutline, lockClosedOutline });
  }

  login(): void {
    if (!this.email || !this.password) {
      this.error = 'Inserisci email e password.';
      return;
    }
    this.loading = true;
    this.error   = '';

    this.auth.login(this.email, this.password).subscribe({
      next: res => {
        this.loading = false;
        if (res.status === 'success') {
          if (res.user?.ruolo === 'automobilista') {
            this.router.navigate(['/dashboard'], { replaceUrl: true });
          } else {
            this.error = 'Accesso disponibile solo per automobilisti.';
            this.auth.logout();
          }
        } else {
          this.error = 'Credenziali non valide.';
        }
      },
      error: () => {
        this.loading = false;
        this.error   = 'Errore di connessione. Riprova.';
      }
    });
  }
}
