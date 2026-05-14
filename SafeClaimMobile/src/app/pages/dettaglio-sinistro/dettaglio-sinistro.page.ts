import { Component, Input, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ModalController, ToastController,
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonItem, IonLabel, IonTextarea, IonButton, IonButtons,
  IonBadge, IonIcon, IonSpinner, IonText,
  IonCard, IonCardContent, IonCardHeader, IonCardTitle,
  IonList, IonNote, IonThumbnail, IonImg
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  closeOutline, imageOutline, cloudUploadOutline,
  locationOutline, calendarOutline, carOutline,
  checkmarkCircleOutline, informationCircleOutline
} from 'ionicons/icons';

import { SinistriService } from '../../services/sinistri.service';
import { Sinistro } from '../../models/sinistro.model';

@Component({
  selector: 'app-dettaglio-sinistro',
  standalone: true,
  imports: [
    DatePipe, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonItem, IonLabel, IonTextarea, IonButton, IonButtons,
    IonBadge, IonIcon, IonSpinner, IonText,
    IonCard, IonCardContent, IonCardHeader, IonCardTitle,
    IonList, IonNote, IonThumbnail, IonImg
  ],
  templateUrl: './dettaglio-sinistro.page.html',
  styleUrls: ['./dettaglio-sinistro.page.scss']
})
export class DettaglioSinistroPage implements OnInit {
  @Input() sinistro!: Sinistro;

  immagini:      string[] = [];
  uploadFiles:   File[]   = [];
  previewUrls:   string[] = [];
  uploading      = false;
  uploadError    = '';
  uploadSuccess  = '';

  mapUrl = '';

  constructor(
    private modalCtrl:  ModalController,
    private toastCtrl:  ToastController,
    private sinistriSvc: SinistriService
  ) {
    addIcons({
      closeOutline, imageOutline, cloudUploadOutline,
      locationOutline, calendarOutline, carOutline,
      checkmarkCircleOutline, informationCircleOutline
    });
  }

  ngOnInit(): void {
    if (this.sinistro?.immagini?.length) {
      this.immagini = this.sinistro.immagini.map((img: any) => {
        if (typeof img === 'string')  return img;
        if (img.secure_url)           return img.secure_url;
        if (img.url)                  return img.url;
        if (img.public_id)            return `https://res.cloudinary.com/dm6estjhs/image/upload/${img.public_id}`;
        return null;
      }).filter(Boolean) as string[];
    }

    const lat = this.sinistro?.geolocalizzazione?.latitudine ?? this.sinistro?.latitudine;
    const lng = this.sinistro?.geolocalizzazione?.longitudine ?? this.sinistro?.longitudine;
    if (lat && lng) {
      this.mapUrl = `https://maps.google.com/?q=${lat},${lng}`;
    }
  }

  statoColor(stato?: string): string {
    switch (stato) {
      case 'APERTO':          return 'success';
      case 'CHIUSO':          return 'medium';
      case 'IN ANALISI':      return 'warning';
      case 'IN ASSEGNAZIONE': return 'primary';
      default:                return 'medium';
    }
  }

  openMap(): void {
    if (this.mapUrl) window.open(this.mapUrl, '_system');
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files) return;
    const files     = Array.from(input.files);
    this.uploadFiles = files;
    this.previewUrls = [];
    this.uploadError = '';
    this.uploadSuccess = '';

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = e => this.previewUrls.push(e.target?.result as string);
      reader.readAsDataURL(file);
    });
  }

  inviaImmagini(): void {
    if (!this.uploadFiles.length || !this.sinistro._id) return;
    this.uploading    = true;
    this.uploadError  = '';
    this.uploadSuccess = '';

    this.sinistriSvc.uploadImmagini(this.sinistro._id, this.uploadFiles).subscribe({
      next: async () => {
        this.immagini     = [...this.immagini, ...this.previewUrls];
        this.previewUrls  = [];
        this.uploadFiles  = [];
        this.uploading    = false;
        this.uploadSuccess = 'Immagini caricate!';
        const toast = await this.toastCtrl.create({
          message:  'Immagini caricate con successo!',
          duration: 2000,
          color:    'success',
          position: 'bottom'
        });
        await toast.present();
        setTimeout(() => this.dismiss(), 2000);
      },
      error: async () => {
        this.uploading   = false;
        this.uploadError = 'Errore durante il caricamento. Riprova.';
        const toast = await this.toastCtrl.create({
          message:  'Errore nel caricamento delle immagini.',
          duration: 2500,
          color:    'danger',
          position: 'bottom'
        });
        await toast.present();
      }
    });
  }

  dismiss(): void { this.modalCtrl.dismiss(); }
}
