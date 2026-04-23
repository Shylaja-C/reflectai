"""
PDF generation using ReportLab.
Generates work order PDFs and full inspection report PDFs.
"""
import os
from pathlib import Path
from datetime import datetime
from typing import Optional

from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, PageBreak,
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from sqlalchemy.orm import Session

from app import models
from app.config import settings

REPORTS_DIR = Path("./reports")
REPORTS_DIR.mkdir(parents=True, exist_ok=True)

STATUS_COLORS = {
    "PASS": colors.HexColor("#16a34a"),
    "WARNING": colors.HexColor("#d97706"),
    "FAIL": colors.HexColor("#dc2626"),
}


def _header_footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica-Bold", 9)
    canvas.setFillColor(colors.HexColor("#1e40af"))
    canvas.drawString(2 * cm, A4[1] - 1.2 * cm, "ReflectAI — Road Asset Retroreflectivity Platform")
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(colors.grey)
    canvas.drawRightString(A4[0] - 2 * cm, A4[1] - 1.2 * cm, f"Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')}")
    canvas.drawCentredString(A4[0] / 2, 1 * cm, f"Page {doc.page}")
    canvas.restoreState()


def generate_work_order_pdf(db: Session, work_order: models.WorkOrder) -> str:
    asset = work_order.asset
    if not asset:
        asset = db.query(models.Asset).filter(models.Asset.id == work_order.asset_id).first()

    out_path = REPORTS_DIR / f"work_order_{work_order.id}.pdf"
    doc = SimpleDocTemplate(str(out_path), pagesize=A4, topMargin=2 * cm, bottomMargin=2 * cm)
    styles = getSampleStyleSheet()
    story = []

    # Title
    title_style = ParagraphStyle("title", fontSize=18, fontName="Helvetica-Bold",
                                  textColor=colors.HexColor("#1e40af"), spaceAfter=6)
    story.append(Paragraph("MAINTENANCE WORK ORDER", title_style))
    story.append(Paragraph(f"Work Order #{work_order.id}", styles["Normal"]))
    story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#1e40af")))
    story.append(Spacer(1, 0.4 * cm))

    if asset:
        threshold_pct = ((asset.rl_threshold - asset.rl_value) / asset.rl_threshold * 100) if asset.rl_threshold else 0
        maps_url = f"https://www.google.com/maps?q={asset.gps_lat},{asset.gps_lon}"
        status_color = STATUS_COLORS.get(asset.compliance_status, colors.black)

        data = [
            ["Field", "Value"],
            ["Asset ID", str(asset.id)],
            ["Asset Type", asset.asset_type.value.replace("_", " ").title()],
            ["GPS Location", f"{asset.gps_lat:.6f}, {asset.gps_lon:.6f}"],
            ["Google Maps", maps_url],
            ["Current RL Value", f"{asset.rl_value:.1f} mcd/lx/m²"],
            ["IRC Minimum Required", f"{asset.rl_threshold:.1f} mcd/lx/m²"],
            ["% Below Threshold", f"{threshold_pct:.1f}%"],
            ["Compliance Status", asset.compliance_status.value],
            ["Weather Condition", asset.weather_condition or "N/A"],
            ["Date of Inspection", asset.created_at.strftime("%Y-%m-%d %H:%M UTC") if asset.created_at else "N/A"],
            ["Confidence Score", f"{asset.confidence_score * 100:.1f}%"],
        ]

        table = Table(data, colWidths=[6 * cm, 11 * cm])
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e40af")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 10),
            ("BACKGROUND", (0, 1), (0, -1), colors.HexColor("#f1f5f9")),
            ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(table)
        story.append(Spacer(1, 0.5 * cm))

        # Action required box
        action_style = ParagraphStyle("action", fontSize=11, fontName="Helvetica-Bold",
                                       textColor=colors.white, backColor=colors.HexColor("#dc2626"),
                                       borderPadding=8, spaceAfter=4)
        story.append(Paragraph("ACTION REQUIRED: Immediate retroreflective treatment or replacement", action_style))
        story.append(Spacer(1, 0.3 * cm))
        story.append(Paragraph(
            f"This asset is <b>{threshold_pct:.1f}%</b> below the IRC minimum retroreflectivity standard. "
            "Maintenance must be scheduled within 30 days to ensure road safety compliance.",
            styles["Normal"]
        ))

    doc.build(story, onFirstPage=_header_footer, onLaterPages=_header_footer)
    return str(out_path)


def generate_job_report_pdf(db: Session, job: models.Job) -> str:
    assets = db.query(models.Asset).filter(models.Asset.job_id == job.id).all()
    out_path = REPORTS_DIR / f"report_job_{job.id}.pdf"
    doc = SimpleDocTemplate(str(out_path), pagesize=A4, topMargin=2.5 * cm, bottomMargin=2 * cm)
    styles = getSampleStyleSheet()
    story = []

    # Cover
    title_style = ParagraphStyle("title", fontSize=22, fontName="Helvetica-Bold",
                                  textColor=colors.HexColor("#1e40af"), spaceAfter=8, alignment=TA_CENTER)
    story.append(Spacer(1, 1 * cm))
    story.append(Paragraph("ROAD ASSET RETROREFLECTIVITY", title_style))
    story.append(Paragraph("INSPECTION REPORT", title_style))
    story.append(HRFlowable(width="100%", thickness=3, color=colors.HexColor("#1e40af")))
    story.append(Spacer(1, 0.5 * cm))

    # Job summary
    pass_count = sum(1 for a in assets if a.compliance_status == models.ComplianceStatus.PASS)
    warn_count = sum(1 for a in assets if a.compliance_status == models.ComplianceStatus.WARNING)
    fail_count = sum(1 for a in assets if a.compliance_status == models.ComplianceStatus.FAIL)
    avg_rl = sum(a.rl_value for a in assets) / len(assets) if assets else 0
    compliance_pct = (pass_count / len(assets) * 100) if assets else 0

    summary_data = [
        ["Job Name", job.name],
        ["Highway", job.highway_name],
        ["Inspection Date", job.created_at.strftime("%Y-%m-%d") if job.created_at else "N/A"],
        ["Total Frames Processed", str(job.total_frames)],
        ["Total Assets Detected", str(len(assets))],
        ["Compliant (PASS)", f"{pass_count} ({compliance_pct:.1f}%)"],
        ["Warning", str(warn_count)],
        ["Failed (FAIL)", str(fail_count)],
        ["Average RL Value", f"{avg_rl:.1f} mcd/lx/m²"],
    ]

    summary_table = Table(summary_data, colWidths=[7 * cm, 10 * cm])
    summary_table.setStyle(TableStyle([
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 0.5 * cm))
    story.append(Paragraph("[Map screenshot placeholder — integrate with Leaflet export in production]",
                            ParagraphStyle("note", fontSize=9, textColor=colors.grey, alignment=TA_CENTER)))
    story.append(PageBreak())

    # Asset table
    story.append(Paragraph("Asset Readings", ParagraphStyle("h2", fontSize=14, fontName="Helvetica-Bold",
                                                              textColor=colors.HexColor("#1e40af"), spaceAfter=8)))
    headers = ["ID", "Type", "RL Value", "Threshold", "Status", "Lat", "Lon", "Weather"]
    rows = [headers]
    for a in assets[:200]:  # cap at 200 rows for PDF size
        rows.append([
            str(a.id),
            a.asset_type.value.replace("_", " ").title()[:18],
            f"{a.rl_value:.1f}",
            f"{a.rl_threshold:.1f}",
            a.compliance_status.value,
            f"{a.gps_lat:.4f}",
            f"{a.gps_lon:.4f}",
            a.weather_condition or "",
        ])

    asset_table = Table(rows, colWidths=[1.2*cm, 3.5*cm, 2*cm, 2*cm, 1.8*cm, 2.2*cm, 2.2*cm, 1.8*cm])
    asset_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e40af")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 7),
        ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#cbd5e1")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    # Colour status column
    for i, a in enumerate(assets[:200], start=1):
        c = STATUS_COLORS.get(a.compliance_status, colors.black)
        asset_table.setStyle(TableStyle([("TEXTCOLOR", (4, i), (4, i), c)]))

    story.append(asset_table)

    doc.build(story, onFirstPage=_header_footer, onLaterPages=_header_footer)
    return str(out_path)
