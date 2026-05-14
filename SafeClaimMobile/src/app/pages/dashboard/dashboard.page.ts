import { Component, OnInit, OnDestroy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription, timer } from 'rxjs';
import {
  ModalController, AlertController,
  IonHeader, IonToolbar, IonTitle, IonContent,
  IonRefresher, IonRefresherContent,
  IonCard, IonCardContent,
  IonGrid, IonRow, IonCol,
  IonBadge, IonSearchbar,
  IonFab, IonFabButton,
  IonIcon, IonButton, IonButtons,
  IonItem, IonLabel, IonList, IonSpinner
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  medkitOutline, addOutline, logOutOutline,
  carOutline, carSportOutline, calendarOutline,
  clipboardOutline, searchOutline, refreshOutline
} from 'ionicons/icons';

import { AuthService } from '../../services/auth.service';
import { SinistriService } from '../../services/sinistri.service';
import { VeicoliService } from '../../services/veicoli.service';
import { Sinistro } from '../../models/sinistro.model';
import { Veicolo } from '../../models/veicolo.model';
import { User } from '../../models/user.model';
import { NuovoSinistroPage } from '../nuovo-sinistro/nuovo-sinistro.page';
import { DettaglioSinistroPage } from '../dettaglio-sinistro/dettaglio-sinistro.page';
import { RichiestaSoccorsoPage } from '../richiesta-soccorso/richiesta-soccorso.page';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    DatePipe, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent,
    IonRefresher, IonRefresherContent,
    IonCard, IonCardContent,
    IonGrid, IonRow, IonCol,
    IonBadge, IonSearchbar,
    IonFab, IonFabButton,
    IonIcon, IonButton, IonButtons,
    IonItem, IonLabel, IonList, IonSpinner
  ],
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss']
})
export class DashboardPage implements OnInit, OnDestroy {
  user?: User;
  sinistri: Sinistro[] = [];
  veicoli:  Veicolo[]  = [];
  searchTerm = '';
  loading    = true;

  private refreshSub?: Subscription;
  private dataSub = new Subscription();

  constructor(
    private auth:           AuthService,
    private sinistriSvc:    SinistriService,
    private veicoliSvc:     VeicoliService,
    private modalCtrl:      ModalController,
    private alertCtrl:      AlertController,
    private router:         Router
  ) {
    addIcons({
      medkitOutline, addOutline, logOutOutline,
      carOutline, carSportOutline, calendarOutline,
      clipboardOutline, searchOutline, refreshOutline
    });
  }

  ngOnInit(): void {
    this.user = this.auth.currentUser;

    this.dataSub.add(
      this.sinistriSvc.sinistri$.subscribe(data => {
        this.sinistri = data;
        this.loading  = false;
      })
    );

    this.dataSub.add(
      this.veicoliSvc.veicoli$.subscribe(data => this.veicoli = data)
    );

    this.refreshSub = timer(0, 15000).subscribe(() => this.caricaDati());
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
    this.dataSub.unsubscribe();
  }

  caricaDati(): void {
    const userId = this.auth.currentUser?.id;
    if (userId) {
      this.veicoliSvc.askVeicoliUtente(userId);
      this.sinistriSvc.askSinistri(userId);
    }
  }

  get sinistriFiltrati(): Sinistro[] {
    if (!this.searchTerm.trim()) return this.sinistri;
    const s = this.searchTerm.toLowerCase();
    return this.sinistri.filter(sin =>
      sin.targa?.toLowerCase().includes(s) ||
      sin.descrizione?.toLowerCase().includes(s) ||
      sin.stato?.toLowerCase().includes(s)
    );
  }

  async handleRefresh(event: any): Promise<void> {
    this.caricaDati();
    setTimeout(() => event.target.complete(), 1500);
  }

  async openNuovoSinistro(): Promise<void> {
    const modal = await this.modalCtrl.create({ component: NuovoSinistroPage });
    modal.onDidDismiss().then(({ data }) => {
      if (data?.created) this.caricaDati();
    });
    await modal.present();
  }

  async openDettaglio(s: Sinistro): Promise<void> {
    const modal = await this.modalCtrl.create({
      component: DettaglioSinistroPage,
      componentProps: { sinistro: s }
    });
    modal.onDidDismiss().then(() => this.caricaDati());
    await modal.present();
  }

  async openSoccorso(): Promise<void> {
    const modal = await this.modalCtrl.create({ component: RichiestaSoccorsoPage });
    await modal.present();
  }

  async logout(): Promise<void> {
    const alert = await this.alertCtrl.create({
      header:  'Logout',
      message: 'Vuoi disconnetterti?',
      buttons: [
        { text: 'Annulla', role: 'cancel' },
        {
          text: 'Esci',
          role: 'confirm',
          handler: () => {
            this.auth.logout();
            this.router.navigate(['/login'], { replaceUrl: true });
          }
        }
      ]
    });
    await alert.present();
  }

  statoColor(stato?: string): string {
    switch (stato) {
      case 'APERTO':        return 'success';
      case 'CHIUSO':        return 'medium';
      case 'IN ANALISI':    return 'warning';
      case 'IN ASSEGNAZIONE': return 'primary';
      default:              return 'medium';
    }
  }
}
