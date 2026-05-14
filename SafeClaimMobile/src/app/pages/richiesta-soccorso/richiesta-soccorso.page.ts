import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  ModalController, ToastController,
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonItem, IonLabel, IonInput, IonSelect, IonSelectOption,
  IonButton, IonButtons, IonSpinner, IonText, IonIcon,
  IonCard, IonCardContent, IonCardHeader, IonCardTitle,
  IonList, IonBadge, IonNote
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  closeOutline, medkitOutline, locationOutline,
  carOutline, refreshOutline, sendOutline, timeOutline
} from 'ionicons/icons';

import { AuthService } from '../../services/auth.service';
import { VeicoliService } from '../../services/veicoli.service';
import { Veicolo } from '../../models/veicolo.model';
import { environment } from '../../../environments/environment';

interface RichiestaSoccorso {
  id: number;
  id_automobilista: number;
  data_richiesta: string;
  stato: string;
}

@Component({
  selector: 'app-richiesta-soccorso',
  standalone: true,
  imports: [
    FormsModule, DatePipe,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonItem, IonLabel, IonInput, IonSelect, IonSelectOption,
    IonButton, IonButtons, IonSpinner, IonText, IonIcon,
    IonCard, IonCardContent, IonCardHeader, IonCardTitle,
    IonList, IonBadge, IonNote
  ],
  templateUrl: './richiesta-soccorso.page.html',
  styleUrls: ['./richiesta-soccorso.page.scss']
})
export class RichiestaSoccorsoPage implements OnInit {
  veicoli:          Veicolo[]           = [];
  richieste:        RichiestaSoccorso[] = [];
  targaSelezionata  = '';

  lat: number | null = null;
  lon: number | null = null;
  indirizzoRilevato = '';
  indirizzoManuale  = '';
  geoLoading        = false;
  geoErrore         = '';

  loading          = false;
  errore           = '';
  successo         = '';
  loadingRichieste = false;

  constructor(
    private modalCtrl:   ModalController,
    private toastCtrl:   ToastController,
    private http:        HttpClient,
    private auth:        AuthService,
    private veicoliSvc:  VeicoliService
  ) {
    addIcons({
      closeOutline, medkitOutline, locationOutline,
      carOutline, refreshOutline, sendOutline, timeOutline
    });
  }

  ngOnInit(): void {
    const userId = this.auth.currentUser?.id;
    if (userId) {
      this.veicoliSvc.getVeicoliUtente(userId).subscribe({
        next: data => this.veicoli = data
      });
      this.caricaRichieste(userId);
    }
    this.rilievaPosizioneAuto();
  }

  rilievaPosizioneAuto(): void {
    if (!navigator.geolocation) {
      this.geoErrore = 'Geolocalizzazione non supportata.';
      return;
    }
    this.geoLoading = true;
    this.geoErrore  = '';

    navigator.geolocation.getCurrentPosition(
      async pos => {
        this.lat        = pos.coords.latitude;
        this.lon        = pos.coords.longitude;
        this.geoLoading = false;
        await this.geocodeInverso(this.lat, this.lon);
      },
      () => {
        this.geoLoading = false;
        this.geoErrore  = 'Posizione non disponibile. Inserisci l\'indirizzo manualmente.';
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  private async geocodeInverso(lat: number, lon: number): Promise<void> {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`;
      const res = await fetch(url, { headers: { 'Accept-Language': 'it' } });
      if (res.ok) {
        const data = await res.json();
        this.indirizzoRilevato = data.display_name ?? '';
      }
    } catch {}
  }

  caricaRichieste(userId: number): void {
    this.loadingRichieste = true;
    this.http.get<RichiestaSoccorso[]>(`${environment.apiSoccorsoUrl}soccorso/utente/${userId}`).subscribe({
      next:  data => { this.richieste = data; this.loadingRichieste = false; },
      error: ()   => { this.loadingRichieste = false; }
    });
  }

  invia(): void {
    this.errore = '';
    if (!this.targaSelezionata) { this.errore = 'Seleziona un veicolo.'; return; }
    const userId = this.auth.currentUser?.id;
    if (!userId) { this.errore = 'Utente non autenticato.'; return; }
    if (this.lat === null && !this.indirizzoManuale?.trim()) {
      this.errore = 'Inserisci un indirizzo manuale.';
      return;
    }

    this.loading = true;
    const now    = new Date();
    const payload: any = {
      id_automobilista: userId,
      targa:            this.targaSelezionata,
      data_richiesta:   this.formatDateTime(now),
      orario_arrivo:    null,
      durata_soccorso:  null,
      note:             ''
    };
    if (this.lat !== null) payload.lat = this.lat;
    if (this.lon !== null) payload.lon = this.lon;
    if (this.indirizzoManuale?.trim()) payload.indirizzo = this.indirizzoManuale.trim();

    this.http.post<any>(`${environment.apiSoccorsoUrl}soccorso`, payload).subscribe({
      next: async () => {
        this.loading  = false;
        this.successo = 'Richiesta inviata! Il soccorso è in arrivo.';
        const toast = await this.toastCtrl.create({
          message:  '🚨 Soccorso richiesto! Arrivo in corso.',
          duration: 3000,
          color:    'success',
          position: 'top'
        });
        await toast.present();
        if (userId) this.caricaRichieste(userId);
        setTimeout(() => this.dismiss(), 2500);
      },
      error: async err => {
        this.loading = false;
        this.errore  = err.error?.error ?? 'Errore durante l\'invio. Riprova.';
        const toast = await this.toastCtrl.create({
          message:  this.errore,
          duration: 3000,
          color:    'danger',
          position: 'bottom'
        });
        await toast.present();
      }
    });
  }

  private formatDateTime(date: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${p(date.getMonth()+1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`;
  }

  formatOra(dataString: string): string {
    try {
      let iso = dataString.replace(' ', 'T');
      if (!iso.includes('+') && !iso.endsWith('Z')) iso += 'Z';
      const d = new Date(iso);
      const off = new Date().getTimezoneOffset() / 60;
      d.setHours(d.getHours() - off);
      const p = (n: number) => String(n).padStart(2, '0');
      return `${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
    } catch { return dataString; }
  }

  statoColor(stato: string): string {
    const map: Record<string, string> = {
      'in_attesa':  'warning',
      'in_arrivo':  'primary',
      'completato': 'success',
      'annullato':  'danger',
    };
    return map[stato?.toLowerCase()] ?? 'medium';
  }

  dismiss(): void { this.modalCtrl.dismiss(); }
}
