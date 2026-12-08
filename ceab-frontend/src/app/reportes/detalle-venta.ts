import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';

interface VentaDetalleItem {
  id: number;
  venta_id: number;
  producto_id: number;
  producto_nombre: string;
  cantidad: number;
  precio_unitario: string;
  total: string;
}

interface VentaDetalle {
  id: number;
  cliente_id: number | null;
  cliente_nombre?: string | null;
  cliente_tipo_cliente?: 'particular' | 'negocio' | null;
  cliente_nombre_negocio?: string | null;
  tipo: 'venta' | 'reservada';
  fecha_venta: string;
  monto_total: number;
  observaciones?: string | null;
  confirmada: boolean;
  items?: VentaDetalleItem[];
}

@Component({
  selector: 'app-detalle-venta',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatTableModule,
    MatIconModule,
    MatCardModule,
  ],
  templateUrl: './detalle-venta.html',
  styleUrls: ['./detalle-venta.css'],
})
export class DetalleVenta {
  ventaDetalle: VentaDetalle;
  columnas = ['producto', 'cantidad', 'precio_unitario', 'total'];

  constructor(@Inject(MAT_DIALOG_DATA) public data: VentaDetalle) {
    this.ventaDetalle = data;
  }

  async exportarPdfDetalle(): Promise<void> {
    const { default: jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');

    const doc = new jsPDF('portrait', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPosition = 15;

    // ═══════════════════════════════════════════════════════════════════
    // ENCABEZADO
    // ═══════════════════════════════════════════════════════════════════

    doc.setDrawColor(26, 122, 74);
    doc.setLineWidth(1);
    doc.line(15, yPosition, pageWidth - 15, yPosition);
    yPosition += 12;

    doc.setFontSize(18);
    doc.setTextColor(26, 122, 74);
    doc.setFont('helvetica', 'bold');
    doc.text('DETALLE DE VENTA', 15, yPosition);
    yPosition += 8;

    // ═══════════════════════════════════════════════════════════════════
    // INFORMACIÓN GENERAL
    // ═══════════════════════════════════════════════════════════════════

    doc.setFontSize(9);
    doc.setTextColor(102, 102, 102);
    doc.setFont('helvetica', 'normal');

    const hoy = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    doc.text(`Generado: ${hoy} | ${new Date().toLocaleTimeString('es-ES')}`, 15, yPosition);
    yPosition += 6;

    // Datos de la venta
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(26, 122, 74);
    doc.text(`ID Venta: #${this.ventaDetalle.id}`, 15, yPosition);
    yPosition += 6;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text(
      `Fecha: ${this.formatearFecha(this.ventaDetalle.fecha_venta)}`,
      15,
      yPosition
    );
    yPosition += 5;
    doc.text(
      `Cliente: ${this.ventaDetalle.cliente_nombre || 'Sin cliente'}`,
      15,
      yPosition
    );
    yPosition += 5;
    doc.text(`Tipo: ${this.ventaDetalle.tipo}`, 15, yPosition);
    yPosition += 5;
    doc.text(
      `Estado: ${this.ventaDetalle.confirmada ? 'Confirmada' : 'Pendiente'}`,
      15,
      yPosition
    );
    yPosition += 8;

    // ═══════════════════════════════════════════════════════════════════
    // TABLA DE PRODUCTOS
    // ═══════════════════════════════════════════════════════════════════

    const rows = (this.ventaDetalle.items || []).map((item) => [
      item.producto_nombre,
      item.cantidad.toString(),
      `Bs. ${Number(item.precio_unitario).toFixed(2)}`,
      `Bs. ${Number(item.total).toFixed(2)}`,
    ]);

    autoTable(doc, {
      startY: yPosition,
      head: [['Producto', 'Cantidad', 'Precio Unitario', 'Total']],
      body: rows,
      theme: 'grid',
      headStyles: {
        fillColor: [26, 122, 74],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 10,
        cellPadding: 4,
      },
      bodyStyles: {
        fontSize: 9,
        cellPadding: 3,
      },
      alternateRowStyles: {
        fillColor: [232, 245, 238],
      },
      margin: { left: 15, right: 15 },
    });

    // ═══════════════════════════════════════════════════════════════════
    // RESUMEN FINAL
    // ═══════════════════════════════════════════════════════════════════

    yPosition = (doc as any).internal.pageSize.getHeight() - 30;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(26, 122, 74);
    doc.text(`TOTAL: Bs. ${Number(this.ventaDetalle.monto_total).toFixed(2)}`, 15, yPosition);

    // Footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    doc.setPage(pageCount);

    doc.setDrawColor(26, 122, 74);
    doc.setLineWidth(0.5);
    doc.line(15, pageHeight - 12, pageWidth - 15, pageHeight - 12);

    doc.setFontSize(8);
    doc.setTextColor(128, 128, 128);
    doc.setFont('helvetica', 'normal');
    doc.text('CEAB - Sistema de Gestión de Ventas', 15, pageHeight - 7);
    doc.text(
      `Página 1 de 1`,
      pageWidth - 30,
      pageHeight - 7,
      { align: 'right' }
    );

    doc.save(`venta-#${this.ventaDetalle.id}-${this.formatearFecha(this.ventaDetalle.fecha_venta)}.pdf`);
  }

  private formatearFecha(fecha: string | Date): string {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  }

  get totalItems(): number {
    return (this.ventaDetalle.items || []).reduce((sum, item) => sum + item.cantidad, 0);
  }
}
