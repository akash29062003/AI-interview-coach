import io
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import inch

def generate_interview_pdf(
    user_name: str,
    role: str,
    difficulty: str,
    date_str: str,
    overall_score: float,
    report_data: dict,
    questions_data: list
) -> bytes:
    buffer = io.BytesIO()
    # Margins: 0.75 in (54 pt)
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=54,
        leftMargin=54,
        topMargin=54,
        bottomMargin=54
    )
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=colors.HexColor('#1E293B'),
        spaceAfter=8
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=15,
        textColor=colors.HexColor('#64748B'),
        spaceAfter=20
    )
    
    heading1_style = ParagraphStyle(
        'Heading1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=19,
        textColor=colors.HexColor('#0F172A'),
        spaceBefore=14,
        spaceAfter=8,
        keepWithNext=True
    )
    
    heading2_style = ParagraphStyle(
        'Heading2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        textColor=colors.HexColor('#334155'),
        spaceBefore=10,
        spaceAfter=6,
        keepWithNext=True
    )
    
    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#334155'),
        spaceAfter=6
    )

    body_bold_style = ParagraphStyle(
        'BodyBold',
        parent=body_style,
        fontName='Helvetica-Bold'
    )
    
    feedback_style = ParagraphStyle(
        'Feedback',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor('#475569'),
        leftIndent=15,
        spaceAfter=6
    )

    story = []
    
    # Header / Title Block
    story.append(Paragraph("AI Interview Coach - Report Card", title_style))
    story.append(Paragraph(f"Candidate: {user_name}  |  Role: {role} ({difficulty})  |  Date: {date_str}", subtitle_style))
    
    # Summary Grid / Scorecard
    score_data = [
        [
            Paragraph("<b>Overall Score</b>", body_style),
            Paragraph(f"<b>{overall_score:.1f} / 10.0</b>", body_style),
            Paragraph("<b>Readiness Level</b>", body_style),
            Paragraph(f"<b>{report_data.get('readiness_level', 'N/A')}</b>", body_style),
        ],
        [
            Paragraph("Technical Score", body_style),
            Paragraph(f"{report_data.get('technical_score', 0.0):.1f} / 10.0", body_style),
            Paragraph("Communication Score", body_style),
            Paragraph(f"{report_data.get('communication_score', 0.0):.1f} / 10.0", body_style),
        ],
        [
            Paragraph("Problem Solving Score", body_style),
            Paragraph(f"{report_data.get('problem_solving_score', 0.0):.1f} / 10.0", body_style),
            Paragraph("", body_style),
            Paragraph("", body_style)
        ]
    ]
    
    t = Table(score_data, colWidths=[1.8*inch, 1.2*inch, 1.8*inch, 1.2*inch])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#F1F5F9')),
        ('TEXTCOLOR', (0,0), (-1,-1), colors.HexColor('#0F172A')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
    ]))
    
    story.append(t)
    story.append(Spacer(1, 15))
    
    # Executive Summary
    story.append(Paragraph("Executive Summary", heading1_style))
    
    story.append(Paragraph("<b>Key Strengths:</b>", body_bold_style))
    story.append(Paragraph(report_data.get('strength_summary', 'N/A'), body_style))
    story.append(Spacer(1, 8))
    
    story.append(Paragraph("<b>Key Weaknesses:</b>", body_bold_style))
    story.append(Paragraph(report_data.get('weakness_summary', 'N/A'), body_style))
    story.append(Spacer(1, 8))
    
    rec_topics = report_data.get('recommended_topics', [])
    if rec_topics:
        story.append(Paragraph("<b>Recommended Topics to Study:</b>", body_bold_style))
        topics_str = ", ".join(rec_topics) if isinstance(rec_topics, list) else str(rec_topics)
        story.append(Paragraph(topics_str, body_style))
    
    story.append(Spacer(1, 15))
    story.append(PageBreak()) # Start Questions on next page
    
    # Detailed Questions & Answers
    story.append(Paragraph("Detailed Interview Log", heading1_style))
    story.append(Spacer(1, 10))
    
    for idx, q_item in enumerate(questions_data):
        q_elements = []
        q_elements.append(Paragraph(f"<b>Q{idx+1}: {q_item.get('question')}</b>", heading2_style))
        q_elements.append(Paragraph(f"<b>Score:</b> {q_item.get('score', 0.0):.1f} / 10.0", body_style))
        q_elements.append(Spacer(1, 4))
        q_elements.append(Paragraph(f"<b>Your Answer:</b>", body_bold_style))
        q_elements.append(Paragraph(q_item.get('answer') or "No answer provided.", body_style))
        q_elements.append(Spacer(1, 4))
        
        # Build HTML feedback presentation
        feedback_html = ""
        if q_item.get('feedback'):
            feedback_html = q_item.get('feedback')
        else:
            feedback_html = (
                f"<b>Technical Knowledge:</b> {q_item.get('technical_knowledge', 'N/A')}<br/>"
                f"<b>Communication Skills:</b> {q_item.get('communication', 'N/A')}<br/>"
                f"<b>Problem Solving:</b> {q_item.get('problem_solving', 'N/A')}<br/>"
                f"<b>Strengths:</b> {q_item.get('strengths', 'N/A')}<br/>"
                f"<b>Weaknesses:</b> {q_item.get('weaknesses', 'N/A')}"
            )
            
        q_elements.append(Paragraph(f"<b>Evaluation & Feedback:</b>", body_bold_style))
        q_elements.append(Paragraph(feedback_html, feedback_style))
        q_elements.append(Spacer(1, 4))
        
        improved = q_item.get('improved_answer')
        if improved:
            q_elements.append(Paragraph(f"<b>Better Sample Answer:</b>", body_bold_style))
            q_elements.append(Paragraph(improved, feedback_style))
            
        q_elements.append(Spacer(1, 15))
        
        # Keep each question block together to avoid layout splitting
        story.append(KeepTogether(q_elements))
        
    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
