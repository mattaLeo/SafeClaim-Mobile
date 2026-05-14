import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { switchMap, map } from 'rxjs/operators';
import { Sinistro } from '../models/sinistro.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SinistriService {
  private sinistriSubject = new BehaviorSubject<Sinistro[]>([]);
  sinistri$: Observable<Sinistro[]> = this.sinistriSubject.asObservable();

  constructor(private http: HttpClient) {}

  askSinistri(userId?: number): void {
    const url = userId
      ? `${environment.apiSinistriUrl}sinistri?automobilista_id=${userId}`
      : `${environment.apiSinistriUrl}sinistri`;

    this.http.get<Sinistro[]>(url).subscribe({
      next: data => this.sinistriSubject.next(data),
      error: err  => console.error('Errore download sinistri:', err)
    });
  }

  createSinistro(nuovoSinistro: Sinistro): Observable<any> {
    return this.http.post<any>(`${environment.apiSinistriUrl}sinistro`, nuovoSinistro).pipe(
      switchMap((res: any) => {
        this.askSinistri(nuovoSinistro.automobilista_id);
        const sinistroId: string = res?.mongo_id;
        if (sinistroId) {
          return this.creaPraticaSenzaPerito(sinistroId, {
            titolo: `Pratica – ${nuovoSinistro.targa}`,
            descrizione: nuovoSinistro.descrizione ?? ''
          }).pipe(map(() => res));
        }
        return of(res);
      })
    );
  }

  private creaPraticaSenzaPerito(sinistro_id: string, data: any): Observable<any> {
    return this.http.post<any>(`${environment.apiPraticheUrl}sinistro/${sinistro_id}/pratica`, data);
  }

  aggiornaSinistro(sinistroId: string, data: Partial<Sinistro>): Observable<any> {
    return this.http.put<any>(`${environment.apiSinistriUrl}sinistro/${sinistroId}`, data);
  }

  uploadImmagini(sinistroId: string, files: File[]): Observable<any> {
    const formData = new FormData();
    files.forEach(file => formData.append('immagine', file, file.name));
    return this.http.post(`${environment.apiSinistriUrl}sinistro/${sinistroId}/immagini`, formData);
  }

  getSinistroById(sinistroId: string): Observable<any> {
    return this.http.get<any>(`${environment.apiSinistriUrl}sinistro/${sinistroId}`);
  }
}
