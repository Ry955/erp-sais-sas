"use client";

import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

interface PdfProps {
  serialNumber: string;
  brand: string;
  purchaseDate: string;
  durationMonths: number;
  expiresAt: string;
  isValid: boolean;
  daysLeft: number;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  articleDesignation?: string;
  articleCode?: string;
  createdByName: string;
  createdAt: string;
  notes?: string;
}

export function PdfDownloadButton(props: PdfProps) {
  const handleDownload = async () => {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;
    let y = 20;

    // En-tête fond sombre
    doc.setFillColor(17, 24, 39);
    doc.rect(0, 0, pageWidth, 45, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(255, 255, 255);
    doc.text("CERTIFICAT DE GARANTIE", pageWidth / 2, y, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(209, 213, 219);
    doc.text("Document officiel — ERP System", pageWidth / 2, y + 10, { align: "center" });

    y = 65;

    // Numéro de série
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text("NUMÉRO DE SÉRIE", pageWidth / 2, y - 8, { align: "center" });

    doc.setFont("courier", "bold");
    doc.setFontSize(16);
    doc.setTextColor(30, 64, 175);
    doc.text(props.serialNumber, pageWidth / 2, y, { align: "center" });

    y += 14;

    // Séparateur
    doc.setDrawColor(209, 213, 219);
    doc.line(margin, y, pageWidth - margin, y);
    y += 10;

    // Marque / Article
    const halfCol = contentWidth / 2;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text("MARQUE / PRODUIT", margin, y);
    doc.text("ARTICLE", margin + halfCol, y);

    y += 6;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(17, 24, 39);
    doc.text(props.brand, margin, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(55, 65, 81);
    doc.text(props.articleDesignation ?? "—", margin + halfCol, y);

    if (props.articleCode) {
      doc.setFontSize(8);
      doc.setTextColor(156, 163, 175);
      doc.text(props.articleCode, margin + halfCol, y + 5);
    }

    y += 18;

    // Séparateur
    doc.setDrawColor(209, 213, 219);
    doc.line(margin, y, pageWidth - margin, y);
    y += 10;

    // Grille date / durée / expiration
    const thirdCol = contentWidth / 3;
    const gridLabels = ["DATE D'ACHAT", "DURÉE", "EXPIRE LE"];
    const gridValues = [
      new Date(props.purchaseDate).toLocaleDateString("fr-FR"),
      `${props.durationMonths} mois`,
      new Date(props.expiresAt).toLocaleDateString("fr-FR"),
    ];

    gridLabels.forEach((label, i) => {
      const x = margin + thirdCol * i;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text(label, x, y);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);

      if (i === 2) {
        if (props.isValid) {
          doc.setTextColor(22, 101, 52);
        } else {
          doc.setTextColor(220, 38, 38);
        }
      } else {
        doc.setTextColor(17, 24, 39);
      }

      doc.text(gridValues[i], x, y + 7);
    });

    y += 22;

    // Bloc statut
    if (props.isValid) {
      doc.setFillColor(240, 253, 244);
      doc.setDrawColor(187, 247, 208);
    } else {
      doc.setFillColor(254, 242, 242);
      doc.setDrawColor(254, 202, 202);
    }
    doc.roundedRect(margin, y, contentWidth, 14, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    if (props.isValid) {
      doc.setTextColor(22, 101, 52);
    } else {
      doc.setTextColor(185, 28, 28);
    }
    const statusText = props.isValid
      ? `Garantie valide — ${props.daysLeft} jour(s) restant(s)`
      : "Garantie expirée";
    doc.text(statusText, pageWidth / 2, y + 9, { align: "center" });

    y += 24;

    // Section client
    if (props.customerName) {
      doc.setDrawColor(209, 213, 219);
      doc.line(margin, y, pageWidth - margin, y);
      y += 10;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text("CLIENT BÉNÉFICIAIRE", margin, y);
      y += 6;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(17, 24, 39);
      doc.text(props.customerName, margin, y);
      y += 7;

      if (props.customerPhone) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(107, 114, 128);
        doc.text(props.customerPhone, margin, y);
        y += 6;
      }

      if (props.customerEmail) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(107, 114, 128);
        doc.text(props.customerEmail, margin, y);
        y += 6;
      }
    }

    // Notes
    if (props.notes) {
      doc.setDrawColor(209, 213, 219);
      doc.line(margin, y, pageWidth - margin, y);
      y += 10;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(107, 114, 128);
      doc.text("NOTES", margin, y);
      y += 6;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(75, 85, 99);
      const noteLines = doc.splitTextToSize(props.notes, contentWidth);
      doc.text(noteLines, margin, y);
      y += noteLines.length * 5 + 5;
    }

    // Signatures
    doc.setDrawColor(209, 213, 219);
    doc.line(margin, y, pageWidth - margin, y);
    y += 12;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text("Signature vendeur", margin, y);
    doc.text("Signature client", margin + halfCol, y);
    y += 20;

    doc.setDrawColor(156, 163, 175);
    doc.line(margin, y, margin + halfCol - 10, y);
    doc.line(margin + halfCol, y, pageWidth - margin, y);
    y += 5;

    doc.setFontSize(7);
    doc.setTextColor(156, 163, 175);
    doc.text(
      `${props.createdByName} — ${new Date(props.createdAt).toLocaleDateString("fr-FR")}`,
      margin,
      y
    );
    doc.text("Lu et approuvé", margin + halfCol, y);

    // Pied de page
    doc.setFillColor(249, 250, 251);
    doc.rect(0, pageHeight - 20, pageWidth, 20, "F");
    doc.setDrawColor(229, 231, 235);
    doc.line(0, pageHeight - 20, pageWidth, pageHeight - 20);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(156, 163, 175);
    doc.text(
      "Ce certificat est valable uniquement avec une preuve d'achat originale.",
      pageWidth / 2,
      pageHeight - 10,
      { align: "center" }
    );

    doc.save(`garantie-${props.serialNumber}.pdf`);
  };

  return (
    <Button variant="outline" size="sm" onClick={handleDownload}>
      <Download />
      Télécharger PDF
    </Button>
  );
}
