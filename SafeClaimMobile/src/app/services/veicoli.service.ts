import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, tap } from 'rxjs';
import { Veicolo } from '../models/veicolo.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class VeicoliService {
  private veicoliSubject = new BehaviorSubject<Veicolo[]>([]);
  veicoli$ = this.veicoliSubject.asObservable();

  constructor(private http: HttpClient) {}

  getVeicoliUtente(userId: number): Observable<Veicolo[]> {
    return this.http.get<Veicolo[]>(`${environment.apiAssicurazioneUrl}veicoli-utente/${userId}`).pipe(
      tap(data => this.veicoliSubject.next(data))
    );
  }

  askVeicoliUtente(userId: number): void {
    this.getVeicoliUtente(userId).subscribe({
      error: err => console.error('Errore caricamento veicoli:', err)
    });
  }
}
