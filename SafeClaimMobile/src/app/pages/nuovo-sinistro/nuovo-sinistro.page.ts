import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ModalController,
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonItem, IonLabel, IonInput, IonTextarea, IonSelect, IonSelectOption,
  IonButton, IonButtons, IonSpinner, IonText, IonIcon, IonList, IonNote
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline, checkmarkOutline, locationOutline, carOutline } from 'ionicons/icons';

import { AuthService } from '../../services/auth.service';
import { SinistriService } from '../../services/sinistri.service';
import { VeicoliService } from '../../services/veicoli.service';
import { Sinistro } from '../../models/sinistro.model';
import { Veicolo } from '../../models/veicolo.model';

@Component({
  selector: 'app-nuovo-sinistro',
  standalone: true,
  imports: [
    FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonItem, IonLabel, IonInput, IonTextarea, IonSelect, IonSelectOption,
    IonButton, IonButtons, IonSpinner, IonText, IonIcon, IonList, IonNote
  ],
  templateUrl: './nuovo-sinistro.page.html',
  styleUrls: ['./nuovo-sinistro.page.scss']
})
export class NuovoSinistroPage implements OnInit {
  veicoli: Veicolo[] = [];

  formData = {
    targa:        '',
    data_evento:  '',
    descrizione:  '',
    luogo:        '',
    geolocalizzazione: { latitudine: 0, longitudine: 0 }
  };

  maxDate      = '';
  loading      = false;
  error        = '';
  warning      = '';
  success      = '';

  constructor(
    private modalCtrl:   ModalController,
    private auth:        AuthService,
    private sinistriSvc: SinistriService,
    private veicoliSvc:  VeicoliService
  ) {
    addIcons({ closeOutline, checkmarkOutline, locationOutline, carOutline });
  }

  ngOnInit(): void {
    const userId = this.auth.currentUser?.id;
    if (userId) {
      this.veicoliSvc.getVeicoliUtente(userId).subscribe({
        next: data => this.veicoli = data
      });
    }

    const oggi       = new Date();
    this.maxDate     = oggi.toISOString().split('T')[0];
    this.formData.data_evento = this.maxDate;
  }

  private getPosition(): Promise<{ lat: number; lng: number }> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) { reject(new Error('Non supportato')); return; }
      navigator.geolocation.getCurrentPosition(
        p  => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
        e  => reject(e),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  }

  async submit(): Promise<void> {
    if (!this.formData.targa || !this.formData.data_evento || !this.formData.descrizione) {
      this.error = 'Compila tutti i campi obbligatori.';
      return;
    }

    this.loading = true;
    this.error   = '';
    this.warning = '';

    let hasPosition = false;
    try {
      const pos = await this.getPosition();
      this.formData.geolocalizzazione.latitudine  = pos.lat;
      this.formData.geolocalizzazione.longitudine = pos.lng;
      hasPosition = true;
    } catch {
      this.warning = 'Posizione non disponibile. Il sinistro verrà creato senza GPS.';
    }

    const payload: Sinistro = {
      automobilista_id: this.auth.currentUser?.id || 0,
      targa:            this.formData.targa,
      data_evento:      new Date(this.formData.data_evento),
      descrizione:      this.formData.descrizione,
      luogo:            this.formData.luogo?.trim() || undefined,
      ...(hasPosition ? { geolocalizzazione: this.formData.geolocalizzazione } : {})
    };

    this.sinistriSvc.createSinistro(payload).subscribe({
      next: () => {
        this.loading = false;
        this.success = 'Sinistro creato con successo!';
        setTimeout(() => this.modalCtrl.dismiss({ created: true }), 1500);
      },
      error: () => {
        this.loading = false;
        this.error   = 'Errore durante il salvataggio. Riprova.';
      }
    });
  }

  dismiss(): void { this.modalCtrl.dismiss(); }
}
