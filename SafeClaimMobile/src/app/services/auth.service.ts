import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { User } from '../models/user.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _currentUser?: User;

  get currentUser(): User | undefined {
    if (!this._currentUser) {
      const saved = localStorage.getItem('currentUser');
      if (saved) {
        try { this._currentUser = JSON.parse(saved); } catch {}
      }
    }
    return this._currentUser;
  }

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<any> {
    return this.http.post<any>(`${environment.apiAuthUrl}login`, { email, password }).pipe(
      tap(res => {
        if (res.status === 'success') {
          this._currentUser = res.user;
          localStorage.setItem('currentUser', JSON.stringify(res.user));
          localStorage.setItem('userRole', res.user.ruolo);
        }
      })
    );
  }

  updateUser(id: number, data: Partial<User>): Observable<any> {
    const ruolo = localStorage.getItem('userRole') ?? '';
    return this.http.put<any>(`${environment.apiAuthUrl}utente/${id}`, { ...data, ruolo }).pipe(
      tap(res => {
        if (res?.status === 'success') {
          const updated = res.user
            ? { ...res.user, ruolo: this._currentUser?.ruolo ?? ruolo }
            : { ...(this._currentUser as User), ...data };
          this._currentUser = updated as User;
          localStorage.setItem('currentUser', JSON.stringify(this._currentUser));
        }
      })
    );
  }

  logout(): void {
    this._currentUser = undefined;
    localStorage.removeItem('currentUser');
    localStorage.removeItem('userRole');
  }
}
