#!/usr/bin/env python3
"""Fill the official REALMS 2.0 Idea PPT template for Team Zero (IND-03).

Rules:
- Keep every template shape, layout, slide order, header and title untouched.
- Replace only placeholder text inside existing text boxes; keep their run formatting.
- Slide 6 has no content placeholders in the template, so step cards are added in the
  template's own style (white cards, navy/purple/blue/cyan accents, Calibri).
"""
import copy
import os
import sys
from lxml import etree
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN

SRC = 'template/Realms-2.0-Idea-PPT-Template.pptx'
OUT = 'docs/Realms-2.0-Idea-PPT-Team-Zero.pptx'
A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
XML_SPACE = '{http://www.w3.org/XML/1998/namespace}space'


def shape_by_name(slide, name):
    for sh in slide.shapes:
        if sh.name == name:
            return sh
    raise KeyError(f'shape {name} not found')


def set_paragraphs(shape, items):
    """items: list of paragraphs. Each is '' (blank spacer), or a str, or a list of
    (text, bold) tuples. Paragraph/run formatting is copied from the template box."""
    tf = shape.text_frame
    txBody = tf._txBody
    old_ps = txBody.findall(A + 'p')
    tmpl = []
    for p in old_ps:
        pPr = p.find(A + 'pPr')
        r = p.find(A + 'r')
        rPr = r.find(A + 'rPr') if r is not None else None
        tmpl.append((
            copy.deepcopy(pPr) if pPr is not None else None,
            copy.deepcopy(rPr) if rPr is not None else None,
            copy.deepcopy(p),
        ))
    base_pPr = next((t[0] for t in tmpl if t[0] is not None), None)
    base_rPr = next((t[1] for t in tmpl if t[1] is not None), None)
    base_p = tmpl[0][2]
    for p in old_ps:
        txBody.remove(p)

    for i, item in enumerate(items):
        if i < len(tmpl):
            pPr_t, rPr_t, p_t = tmpl[i]
        else:
            pPr_t, rPr_t, p_t = base_pPr, base_rPr, base_p
        newp = copy.deepcopy(p_t)
        for child in list(newp):
            if child.tag in (A + 'r', A + 'br', A + 'fld'):
                newp.remove(child)
        if pPr_t is not None and newp.find(A + 'pPr') is None:
            newp.insert(0, copy.deepcopy(pPr_t))
        if item not in ('', None):
            runs = item if isinstance(item, list) else [(item, False)]
            end = newp.find(A + 'endParaRPr')
            for text, bold in runs:
                r = etree.Element(A + 'r')
                rPr = copy.deepcopy(rPr_t if rPr_t is not None else base_rPr)
                if rPr is None:
                    rPr = etree.SubElement(r, A + 'rPr')
                if bold:
                    rPr.set('b', '1')
                r.append(rPr)
                t = etree.SubElement(r, A + 't')
                t.text = text
                t.set(XML_SPACE, 'preserve')
                if end is not None:
                    end.addprevious(r)
                else:
                    newp.append(r)
        txBody.append(newp)


# ----------------------------------------------------------------------------
# Slide content
# ----------------------------------------------------------------------------

def fill_slide1(s):
    set_paragraphs(shape_by_name(s, 'TextBox 18'), ['HONEGRID'])
    set_paragraphs(shape_by_name(s, 'TextBox 19'), [
        [('Project tagline: ', True), ('Readiness, proven. A browser XR drill that adapts to each worker and issues a competency report.', False)],
        '',
        [('Team / College: ', True), ('Team Zero  •  AITR Indore', False)],
        '',
        [('Track / Domain: ', True), ('Industry and Training  •  Problem IND-03', False)],
    ])
    # Roles stay blank on purpose (team request).
    set_paragraphs(shape_by_name(s, 'TextBox 25'), [
        '01  Alfin Tom George',
        '02  Pawan Vishwakarma',
        '03  Lakshya Malviya',
        '04  Harsh Soni',
    ])
    # Brand block in the free top-right corner: wordmark + tagline + logo (keeps all template boxes in place).
    tb = s.shapes.add_textbox(Inches(12.6), Inches(0.62), Inches(4.72), Inches(1.0))
    tb.name = 'Brand wordmark'
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    p1 = tf.paragraphs[0]
    p1.alignment = PP_ALIGN.RIGHT
    r1 = p1.add_run()
    r1.text = 'Honegrid'
    r1.font.name = 'Calibri'
    r1.font.size = Pt(25)
    r1.font.bold = True
    r1.font.color.rgb = RGBColor(0x1F, 0x27, 0x52)
    p2 = tf.add_paragraph()
    p2.alignment = PP_ALIGN.RIGHT
    p2.space_before = Pt(2)
    r2 = p2.add_run()
    r2.text = 'Readiness, proven'
    r2.font.name = 'Calibri'
    r2.font.size = Pt(14)
    r2.font.color.rgb = RGBColor(0x53, 0x5E, 0x7D)
    logo = 'docs/assets/logo-round-512.png'
    if os.path.exists(logo):
        s.shapes.add_picture(logo, Inches(17.56), Inches(0.52), Inches(1.12), Inches(1.12))


def fill_slide2(s):
    set_paragraphs(shape_by_name(s, 'TextBox 23'), [
        'New helpers run power presses after 10–15 minutes of informal training, with no check that they are ready and no record of their skill.',
        '',
        [('Who experiences it? ', True), ('New helpers and operators (18–30) in auto-component press shops.', False)],
        '',
        [('Where does it occur? ', True), ('Power press pre-start checks: isolate, inspect, guard, PPE.', False)],
    ])
    set_paragraphs(shape_by_name(s, 'TextBox 29'), [
        'Crushed hands end careers and cut output. Injured auto supply-chain workers rose 35% in 2024.',
        '',
        [('Current limitations: ', True), ('on-the-job training and videos give no step-level record, no adaptivity and no proof of readiness.', False)],
        [('Evidence: ', True), ('59% of injured workers had only on-the-job training; inspections happen only after a breakdown. (Safe in India, 2025)', False)],
    ])


def fill_slide3(s):
    set_paragraphs(shape_by_name(s, 'TextBox 23'), [
        [('Browser XR drill. ', True), ('The worker performs 5 pre-start safety steps on a 3D power press.', False)],
        '',
        'It trains the worker, adapts to their mistakes, and issues a competency report.',
    ])
    set_paragraphs(shape_by_name(s, 'TextBox 29'), [
        [('Input: ', True), ('worker clicks parts in 3D. Each action logs step, order, time and hint.', False)],
        '',
        [('Processing: ', True), ('a rule engine grades the run and targets weak steps next. ', False), ('Output: ', True), ('a readiness report.', False)],
    ])
    set_paragraphs(shape_by_name(s, 'TextBox 35'), [
        [('Primary users: ', True), ('new helpers, press operators, trainers.', False)],
        '',
        [('Benefit: ', True), ('safe practice, instant feedback, proof of skill.', False)],
        '',
        [('Deploy: ', True), ('SME press shops, ITIs, training centres.', False)],
    ])


def fill_slide4(s):
    set_paragraphs(shape_by_name(s, 'TextBox 23'), [
        [('• ', True), ('Adaptive engine: ', True), ('the next round targets the exact steps this worker missed or did out of order.', False)],
        [('• ', True), ('Services as software: ', True), ('the product is a readiness level a supervisor can act on, not just a tool.', False)],
        [('• ', True), ('Critical-error rule: ', True), ('power ON before guard stops the round, as a real incident would, and blocks Ready.', False)],
    ])
    set_paragraphs(shape_by_name(s, 'TextBox 29'), [
        [('• ', True), ('Versus OJT and videos: ', True), ('the same drill and the same rubric for every worker, with a record per step.', False)],
        [('• ', True), ('Versus headset VR platforms: ', True), ('runs in any browser, no install or headset, at a fraction of the cost.', False)],
        [('• ', True), ('Differentiator: ', True), ('adaptive retraining plus an auditable competency report from one short XR session.', False)],
    ])


def fill_slide5(s):
    set_paragraphs(shape_by_name(s, 'TextBox 23'), [
        [('Three.js WebXR: ', True), ('3D power press, 5 clickable steps', False)],
        [('React + Vite: ', True), ('checklist, hints, result sheet', False)],
        [('WebXR Device API: ', True), ('laptop, phone and Quest browser', False)],
    ])
    set_paragraphs(shape_by_name(s, 'TextBox 29'), [
        [('Cloudflare Worker: ', True), ('rule-based grading and adaptation', False)],
        [('Cloudflare D1 (SQL): ', True), ('trainees, rounds, reports', False)],
        [('REST API: ', True), ('session, round, report, instructor overview', False)],
        [('Gemini API (optional): ', True), ('3-action coaching note per report', False)],
    ])
    set_paragraphs(shape_by_name(s, 'TextBox 35'), [
        [('Laptop, Android or iPhone browser; ', True), ('Meta Quest browser', False)],
        [('Procedural 3D in code; ', True), ('no external model files', False)],
        [('Git, Node.js, Wrangler local tests, ', True), ('scripted browser test', False)],
    ])


def fill_slide6(s):
    """No content placeholders exist in the template for this slide: add 6 step cards in
    the deck's own style (white rounded cards, navy text, purple/blue/cyan accents)."""
    steps = [
        ('01', 'NEED', '8B52D8', 'Supervisor and operator interviews in Indore press shops (Jan 2027). Pick the task from real failure data.'),
        ('02', 'DESIGN', '2A91E2', 'Map the 5 pre-start steps and their order from Safe in India findings. Set the scoring rubric before building.'),
        ('03', 'BUILD', '46B1CF', 'WebXR scene in Three.js, React interface, Worker API, D1 database. Live in a browser, no install.'),
        ('04', 'TRAIN', '8B52D8', 'Worker does the drill. Every action is logged: step, time, order, hint. Power before guard stops the run.'),
        ('05', 'ADAPT', '2A91E2', 'The engine targets weak steps in the next round. A clean round unlocks a timed mastery check with labels off.'),
        ('06', 'REPORT', '46B1CF', 'Readiness, score, errors, weak skills and next drill go to the supervisor. A pilot measures error rate and time to Ready.'),
    ]
    x0, y0 = 1.19, 3.72
    w, h, gap = 2.72, 4.5, 0.2
    navy = RGBColor(0x1F, 0x27, 0x52)
    muted = RGBColor(0x53, 0x5E, 0x7D)
    for i, (num, head, color, body) in enumerate(steps):
        x = x0 + i * (w + gap)
        accent = RGBColor.from_string(color)
        card = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y0), Inches(w), Inches(h))
        card.name = f'StepCard {num}'
        card.adjustments[0] = 0.07
        card.fill.solid()
        card.fill.fore_color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
        card.line.color.rgb = RGBColor(0xDD, 0xDA, 0xF0)
        card.line.width = Pt(1)
        card.shadow.inherit = False
        tf = card.text_frame
        tf.word_wrap = True
        tf.vertical_anchor = MSO_ANCHOR.TOP
        tf.margin_left = Inches(0.2)
        tf.margin_right = Inches(0.18)
        tf.margin_top = Inches(0.42)
        tf.margin_bottom = Inches(0.14)
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.LEFT
        r = p.add_run()
        r.text = num
        r.font.name = 'Calibri'
        r.font.size = Pt(22)
        r.font.bold = True
        r.font.color.rgb = accent
        p2 = tf.add_paragraph()
        p2.space_before = Pt(2)
        p2.space_after = Pt(12)
        r2 = p2.add_run()
        r2.text = head
        r2.font.name = 'Calibri'
        r2.font.size = Pt(18)
        r2.font.bold = True
        r2.font.color.rgb = navy
        p3 = tf.add_paragraph()
        p3.space_after = Pt(0)
        r3 = p3.add_run()
        r3.text = body
        r3.font.name = 'Calibri'
        r3.font.size = Pt(13)
        r3.font.color.rgb = muted
        # accent bar on top of the card
        bar = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x + 0.2), Inches(y0 + 0.24), Inches(0.55), Inches(0.075))
        bar.name = f'StepBar {num}'
        bar.adjustments[0] = 0.5
        bar.fill.solid()
        bar.fill.fore_color.rgb = accent
        bar.line.fill.background()
        bar.shadow.inherit = False

    note = s.shapes.add_textbox(Inches(1.19), Inches(8.45), Inches(17.6), Inches(0.9))
    note.name = 'Workflow note'
    ntf = note.text_frame
    ntf.word_wrap = True
    np_ = ntf.paragraphs[0]
    nr = np_.add_run()
    nr.text = ('Status, 27 Dec 2026: steps 03–06 are built and run live. Step 01 is planned for January 2027; step 06 '
               'field validation is planned with one SME press shop. Grading and adaptation are a rule engine; one optional AI note '
               '(Gemini, 3 coaching actions) is added to the report for the supervisor.')
    nr.font.name = 'Calibri'
    nr.font.size = Pt(13.5)
    nr.font.color.rgb = muted


def fill_slide7(s):
    set_paragraphs(shape_by_name(s, 'TextBox 23'), [
        [('• ', True), ('Tools: ', True), ('Three.js, React, Cloudflare Worker, D1. No headset is needed.', False)],
        [('• ', True), ('Timeline: ', True), ('prototype live now; field pilot with one SME by Feb 2027.', False)],
        [('• ', True), ('Risk: ', True), ('weak 3D on old phones → low-poly scene and a clear fallback message.', False)],
    ])
    set_paragraphs(shape_by_name(s, 'TextBox 29'), [
        [('• ', True), ('Target: ', True), ('SME auto-component press shops in Indore and Pithampur.', False)],
        [('• ', True), ('Cost (estimate): ', True), ('free software stack; one shared tablet per line.', False)],
        [('• ', True), ('Scalability: ', True), ('new tasks added as data; same rubric for every worker.', False)],
    ])
    set_paragraphs(shape_by_name(s, 'TextBox 35'), [
        [('• ', True), ('Users helped: ', True), ('new helpers and operators on power presses.', False)],
        [('• ', True), ('Expected outcome: ', True), ('a readiness level and step-level record for every worker.', False)],
        [('• ', True), ('Long-term value: ', True), ('fewer hand injuries and lower training cost for SMEs.', False)],
    ])


def main():
    prs = Presentation(SRC)
    slides = list(prs.slides)
    assert len(slides) == 7, f'expected 7 slides, got {len(slides)}'
    fill_slide1(slides[0])
    fill_slide2(slides[1])
    fill_slide3(slides[2])
    fill_slide4(slides[3])
    fill_slide5(slides[4])
    fill_slide6(slides[5])
    fill_slide7(slides[6])
    prs.save(OUT)
    print('saved', OUT)


if __name__ == '__main__':
    sys.exit(main())
