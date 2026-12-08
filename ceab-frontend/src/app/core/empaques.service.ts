import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Empaque {
  id: number;
  nombre: string;
  descripcion: string | null;
  estado: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class EmpaquessService {
  private readonly apiUrl = 'http://127.0.0.1:8000/api/empaques';

  constructor(private http: HttpClient) {}

  listar(): Observable<Empaque[]> {
    return this.http.get<Empaque[]>(this.apiUrl);
  }
}