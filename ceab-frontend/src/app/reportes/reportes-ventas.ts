import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';

import { VentasService, Venta } from '../core/ventas.service';
import { DetalleVenta } from './detalle-venta';

@Component({
  selector: 'app-reportes-ventas',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTableModule,
    MatDialogModule,
    MatTooltipModule,
  ],
  templateUrl: './reportes-ventas.html',
  styleUrls: ['./reportes-ventas.css'],
})
export class ReportesVentas implements OnInit {
  ventas: Venta[] = [];
  fechaDesde = new Date().toISOString().slice(0, 10);
  fechaHasta = new Date().toISOString().slice(0, 10);
  cargando = false;
  mensaje = '';
  error = '';
  columnasTabla = ['fecha', 'cliente', 'tipo', 'total', 'confirmada', 'acciones'];

  constructor(
    private ventasService: VentasService,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.buscar();
  }

  buscar(): void {
    this.cargando = true;
    this.error = '';
    this.mensaje = '';

    const params = {
      fecha_desde: this.fechaDesde,
      fecha_hasta: this.fechaHasta,
    };

    this.ventasService.listar(params)
      .subscribe({
        next: (ventas) => {
          this.ventas = ventas;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.error = err.error?.mensaje || 'No se pudo obtener el reporte de ventas.';
          this.cdr.detectChanges();
        },
        complete: () => {
          this.cargando = false;
          this.cdr.detectChanges();
        }
      });
  }

  async exportarPdf(): Promise<void> {
    const { default: jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');
    
    // Crear documento en orientación landscape
    const doc = new jsPDF('landscape', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPosition = 15;

    // ═══════════════════════════════════════════════════════════════════
    // ENCABEZADO PROFESIONAL
    // ═══════════════════════════════════════════════════════════════════

    // Línea superior decorativa
    doc.setDrawColor(26, 122, 74); // Color primario UDABOL
    doc.setLineWidth(1);
    doc.line(15, yPosition, pageWidth - 15, yPosition);
    yPosition += 12;

    // Título
    doc.setFontSize(20);
    doc.setTextColor(26, 122, 74);
    doc.setFont('helvetica', 'bold');
    doc.text('REPORTE DE VENTAS', 15, yPosition);
    yPosition += 8;

    // Información de generación
    doc.setFontSize(9);
    doc.setTextColor(102, 102, 102);
    doc.setFont('helvetica', 'normal');
    const hoy = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    doc.text(`Generado: ${hoy} | ${new Date().toLocaleTimeString('es-ES')}`, 15, yPosition);
    yPosition += 4;
    doc.text(`Período: ${this.fechaDesde} al ${this.fechaHasta}`, 15, yPosition);
    yPosition += 8;

    // ═══════════════════════════════════════════════════════════════════
    // RESUMEN DE TOTALES
    // ═══════════════════════════════════════════════════════════════════

    // Fondo para resumen
    doc.setFillColor(232, 245, 238); // Color primario claro
    doc.rect(15, yPosition - 2, pageWidth - 30, 18, 'F');
    
    doc.setFontSize(10);
    doc.setTextColor(26, 122, 74);
    doc.setFont('helvetica', 'bold');
    
    const totalVentas = this.ventas.length;
    const totalIngresos = this.totalIngresos;
    const ventasConfirmadas = this.ventas.filter(v => v.confirmada).length;
    const ventasReservadas = this.ventas.filter(v => v.tipo === 'reservada').length;
    const promedioVenta = totalVentas > 0 ? (totalIngresos / totalVentas).toFixed(2) : '0.00';

    const colWidth = (pageWidth - 30) / 4;
    
    doc.text(`Total Ventas: ${totalVentas}`, 20, yPosition + 5);
    doc.text(`Confirmadas: ${ventasConfirmadas}`, 20 + colWidth, yPosition + 5);
    doc.text(`Reservadas: ${ventasReservadas}`, 20 + colWidth * 2, yPosition + 5);
    doc.text(`Promedio: Bs. ${promedioVenta}`, 20 + colWidth * 3, yPosition + 5);

    doc.setFont('helvetica', 'bold');
    doc.text(`INGRESO TOTAL: Bs. ${totalIngresos.toFixed(2)}`, 20, yPosition + 12);

    yPosition += 25;

    // ═══════════════════════════════════════════════════════════════════
    // TABLA DE VENTAS
    // ═══════════════════════════════════════════════════════════════════

    const rows = this.ventas.map((venta) => [
      this.formatearFecha(venta.fecha_venta),
      venta.cliente_nombre || 'Sin cliente',
      venta.cliente_tipo_cliente || '-',
      venta.tipo.charAt(0).toUpperCase() + venta.tipo.slice(1),
      `Bs. ${Number(venta.monto_total).toFixed(2)}`,
      venta.confirmada ? 'Sí' : 'No',
    ]);

    autoTable(doc, {
      startY: yPosition,
      head: [['Fecha', 'Cliente', 'Tipo Cliente', 'Tipo', 'Total', 'Conf.']],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: [26, 122, 74], // Verde UDABOL
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 10,
        cellPadding: 4,
        halign: 'left',
      },
      bodyStyles: {
        fontSize: 9,
        cellPadding: 3,
      },
      alternateRowStyles: {
        fillColor: [232, 245, 238], // Verde claro
      },
      margin: { left: 15, right: 15 },
      didDrawPage: () => {
        // No hacer nada aquí para que el footer se agregue al final
      },
    });

    // ═══════════════════════════════════════════════════════════════════
    // FOOTER
    // ═══════════════════════════════════════════════════════════════════

    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      
      // Línea inferior
      doc.setDrawColor(26, 122, 74);
      doc.setLineWidth(0.5);
      doc.line(15, pageHeight - 12, pageWidth - 15, pageHeight - 12);

      // Numeración de página
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      doc.setFont('helvetica', 'normal');
      doc.text(
        `Página ${i} de ${pageCount}`,
        pageWidth - 30,
        pageHeight - 7,
        { align: 'right' }
      );
      
      doc.text('CEAB - Sistema de Gestión de Ventas', 15, pageHeight - 7);
    }

    doc.save(`reporte-ventas-${this.fechaDesde}_${this.fechaHasta}.pdf`);
  }

  private formatearFecha(fecha: string | Date): string {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  }

  get totalIngresos(): number {
    return this.ventas.reduce((sum, venta) => sum + Number(venta.monto_total), 0);
  }

  verDetalle(venta: Venta): void {
    // Obtener la venta completa con todos sus items desde el backend
    this.ventasService.obtener(venta.id).subscribe({
      next: (ventaCompleta) => {
        // Mapear los items para tener la estructura correcta
        const ventaConItems = {
          ...ventaCompleta,
          items: (ventaCompleta.items || []).map(item => ({
            id: item.id,
            venta_id: ventaCompleta.id,
            producto_id: item.producto_id,
            producto_nombre: item.producto?.nombre || 'Producto desconocido',
            cantidad: item.cantidad,
            precio_unitario: item.precio_unitario.toString(),
            total: (item.cantidad * item.precio_unitario).toString(),
          }))
        };
        
        this.dialog.open(DetalleVenta, {
          width: '800px',
          data: ventaConItems,
          disableClose: false,
        });
      },
      error: (err) => {
        console.error('Error al obtener detalle de venta:', err);
        this.error = 'No se pudo obtener el detalle de la venta';
      }
    });
  }
}
