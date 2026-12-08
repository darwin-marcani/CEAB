import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface UnidadMedida {
  id: number;
  nombre: string;
  abreviatura: string;
  descripcion: string | null;
  estado: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class UnidadesMedidaService {
  private readonly apiUrl = 'http://127.0.0.1:8000/api/unidades-medida';

  constructor(private http: HttpClient) {}

  listar(): Observable<UnidadMedida[]> {
    return this.http.get<UnidadMedida[]>(this.apiUrl);
  }
}