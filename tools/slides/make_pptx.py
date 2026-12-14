"""Builds one .pptx from the JSON that export.mjs writes. Text, tables and code stay editable; diagrams are pictures."""
import json
import re
import sys

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR
from pptx.oxml.ns import qn
from pptx.util import Emu, Pt

PX = 9525  # one slide pixel on the 1280x720 canvas
INK, MUTED, BLUE, PAPER, TINT = (RGBColor.from_string(c) for c in ('18181B', '71717A', '2563EB', 'FFFFFF', 'EFF6FF'))
FONT, MONO = 'Arial', 'Courier New'


def px(v):
    return Emu(int(v * PX))


def runs(par, text, size, color, bold=False):
    """`code` and **bold** marks become formatted runs."""
    for part in re.split(r'(`[^`]*`|\*\*[^*]*\*\*)', str(text)):
        if not part:
            continue
        code, strong = part[0] == '`', part.startswith('**')
        run = par.add_run()
        run.text = part[1:-1] if code else part[2:-2] if strong else part
        run.font.size, run.font.color.rgb = Pt(size), color
        run.font.name, run.font.bold = (MONO if code else FONT), bold or strong


def write(frame, lines, size, color=INK, bold=False, bullet=None, gap=0):
    frame.word_wrap = True
    frame.margin_left = frame.margin_right = frame.margin_top = frame.margin_bottom = 0
    for i, line in enumerate(lines):
        par = frame.paragraphs[0] if i == 0 else frame.add_paragraph()
        par.space_after = Pt(gap)
        if bullet:
            props = par._p.get_or_add_pPr()
            props.set('marL', str(int(px(30))))
            props.set('indent', str(-int(px(30))))
            mark = props.makeelement(qn('a:buAutoNum'), {'type': 'arabicPeriod'}) if bullet == 'num' else props.makeelement(qn('a:buChar'), {'char': '•'})
            props.append(mark)
        runs(par, line, size, color, bold)


def box(slide, x, y, w, h, lines, size, anchor=MSO_ANCHOR.TOP, **kw):
    frame = slide.shapes.add_textbox(px(x), px(y), px(w), px(h)).text_frame
    frame.vertical_anchor = anchor
    write(frame, lines, size, **kw)


def rect(slide, x, y, w, h, color, shape=MSO_SHAPE.RECTANGLE):
    s = slide.shapes.add_shape(shape, px(x), px(y), px(w), px(h))
    s.fill.solid()
    s.fill.fore_color.rgb = color
    s.line.fill.background()
    s.shadow.inherit = False
    return s


def code_box(slide, text, x, y, w):
    h = 48 + 31 * len(text.split('\n'))
    s = rect(slide, x, y, w, h, INK)
    write(s.text_frame, text.split('\n'), 14, color=PAPER)
    s.text_frame.margin_left = s.text_frame.margin_right = px(22)
    s.text_frame.vertical_anchor = MSO_ANCHOR.MIDDLE
    for par in s.text_frame.paragraphs:
        par.alignment = 1
        for run in par.runs:
            run.font.name = MONO
    return h


def build(data, path):
    deck = Presentation()
    deck.slide_width, deck.slide_height = px(1280), px(720)
    layout = deck.slide_layouts[5]  # title only, so the outline view and screen readers get every heading
    for s in data['slides']:
        slide = deck.slides.add_slide(layout)
        kind, title = s.get('k', 'content'), slide.shapes.title
        background = {'title': INK, 'ask': TINT}.get(kind, PAPER)
        slide.background.fill.solid()
        slide.background.fill.fore_color.rgb = background

        def heading(x, y, w, h, size, color=INK):
            title.left, title.top, title.width, title.height = px(x), px(y), px(w), px(h)
            title.text_frame.vertical_anchor = MSO_ANCHOR.TOP
            write(title.text_frame, [s['h']], size, color=color, bold=True)
            title.text_frame.paragraphs[0].alignment = 1

        if kind == 'title':
            box(slide, 72, 120, 1100, 36, [data['label']], 16, color=RGBColor.from_string('93C5FD'))
            heading(72, 170, 1000, 190, 52, PAPER)
            box(slide, 72, 375, 1100, 40, [s['sub']], 18, color=RGBColor.from_string('A1A1AA'))
            rect(slide, 72, 440, 1136, 2, RGBColor.from_string('3F3F46'))
            box(slide, 72, 470, 1100, 180, s.get('points', []), 20, color=PAPER, bullet='num', gap=6)
        elif kind == 'ask':
            box(slide, 72, 70, 600, 32, ['Ask the class'], 16, color=BLUE, bold=True)
            heading(72, 120, 1050, 190, 34)
            for i, choice in enumerate(s.get('choices', [])):
                card = rect(slide, 72 + (i % 2) * 578, 340 + (i // 2) * 120, 558, 100, PAPER)
                card.line.color.rgb = RGBColor.from_string('BFDBFE')
                write(card.text_frame, ['**%s**   %s' % ('ABCD'[i], choice)], 20)
                card.text_frame.margin_left = card.text_frame.margin_right = px(20)
                card.text_frame.vertical_anchor = MSO_ANCHOR.MIDDLE
                card.text_frame.paragraphs[0].alignment = 1
        else:
            heading(72, 52, 1136, 66, 34)
            y = 145
            if s.get('p'):
                box(slide, 72, y, 1136, 44, [s['p']], 20)
                y += 66
            points = s.get('points', [])
            if s.get('code'):
                h = code_box(slide, s['code'], 72, y, 640 if points else 1136)
                if points:
                    box(slide, 750, y, 458, 400, points, 20, bullet='dot', gap=10)
                y += h + 24
            elif points:
                box(slide, 72, y, 1136, 400, points, 25, bullet='dot', gap=20)
            if s.get('table'):
                rows = [s['table']['head']] + s['table']['rows']
                table = slide.shapes.add_table(len(rows), len(rows[0]), px(72), px(y), px(1136), px(62 * len(rows))).table
                for r, row in enumerate(rows):
                    for c, text in enumerate(row):
                        cell = table.cell(r, c)
                        cell.fill.solid()
                        cell.fill.fore_color.rgb = INK if r == 0 else PAPER if r % 2 else RGBColor.from_string('F4F4F5')
                        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
                        runs(cell.text_frame.paragraphs[0], text, 18, PAPER if r == 0 else INK, bold=r == 0 or c == 0)
            if s.get('image'):
                iw, ih = Image.open(s['image']).size
                room = (590 if s.get('tip') else 670) - y
                k = min(1136 / iw, room / ih)
                pic = slide.shapes.add_picture(s['image'], px(72 + (1136 - iw * k) / 2), px(y + (room - ih * k) / 2), px(iw * k), px(ih * k))
                pic._element.nvPicPr.cNvPr.set('descr', 'Diagram: ' + re.sub(r'[`*]', '', s['h']))
            if s.get('tip'):
                rect(slide, 72, 606, 1136, 2, BLUE)
                box(slide, 72, 622, 1136, 70, [s['tip']], 19)
        notes = 'SCRIPT\n' + s['say'] + '\n\nTIPS\n' + s['notes']
        if kind == 'ask':
            answer = 'ABCD'[s['answer']] + '. ' if s.get('choices') else ''
            notes = 'ANSWER: ' + answer + s['why'] + '\n\n' + notes
        if s.get('image'):
            notes += '\n\nThe animated version of this diagram is in the Virtual Lab (Modules > Slides > Present).'
        slide.notes_slide.notes_text_frame.text = re.sub(r'[`*]', '', notes)
    deck.save(path)
    print('Saved', path, '-', len(deck.slides), 'slides')


if __name__ == '__main__':
    with open(sys.argv[1], encoding='utf-8') as f:
        build(json.load(f), sys.argv[2])
