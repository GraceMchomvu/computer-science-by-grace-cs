#!/usr/bin/env python3
"""Build the Paper 4 worked-notes booklets and add them to the reader catalog.

The Week 1–4 slide decks stay as the checklists. These booklets are the
line-by-line explanations, trace tables and mark-point notes that the slides
do not carry. Pages are watermarked the same way as the rest of the reader.
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "assets" / "reader" / "catalog.json"
PAGE_DIR = ROOT / "assets" / "reader" / "p"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"

W, H = 1400, 1940
MARGIN = 64
HEADER_H = 112
BOTTOM = 52
CONTENT_W = W - 2 * MARGIN
INDIGO = (61, 52, 139)
INDIGO_SOFT = (236, 235, 253)
AMBER = (247, 184, 1)
AMBER_SOFT = (255, 241, 199)
TEXT = (22, 19, 43)
MUTED = (90, 86, 112)
LINE = (210, 206, 230)
WHITE = (255, 255, 255)
CODE_BG = (244, 242, 251)

DOCS = {
    "f4a11e0000a1": {
        "title": "Paper 4 Week 1 Notes: files, exceptions and evidence",
        "topic": "Paper 4 Week 1 worked notes: file handling, exception handling, records and how marks are awarded",
        "file_prefix": "p4depth-w1-",
        "build": "week1",
    },
    "f4a11e0000a2": {
        "title": "Paper 4 Week 2 Notes: ADT operations and traces",
        "topic": "Paper 4 Week 2 worked notes: stack, queue, linked list and binary tree with operation traces",
        "file_prefix": "p4depth-w2-",
        "build": "week2",
    },
    "f4a11e0000a3": {
        "title": "Paper 4 Week 3 Notes: sort, search and recursion traces",
        "topic": "Paper 4 Week 3 worked notes: bubble sort, insertion sort, linear search, binary search and recursion with trace tables",
        "file_prefix": "p4depth-w3-",
        "build": "week3",
    },
    "f4a11e0000a4": {
        "title": "Paper 4 Week 4 Notes: encapsulation, inheritance and polymorphism",
        "topic": "Paper 4 Week 4 worked notes: classes, getters and setters, inheritance, polymorphism and evidence",
        "file_prefix": "p4depth-w4-",
        "build": "week4",
    },
}


def stamp(img, page_no, page_count):
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    font = ImageFont.truetype(FONT, 54)
    tile = Image.new("RGBA", (380, 150), (0, 0, 0, 0))
    ImageDraw.Draw(tile).text((12, 40), "Grace.CS", font=font, fill=(61, 52, 139, 42))
    tile = tile.rotate(32, expand=True, resample=Image.Resampling.BICUBIC)
    for y in range(-80, img.height, 260):
        for x in range(-80, img.width, 340):
            overlay.alpha_composite(tile, (x, y))
    base = img.convert("RGBA")
    base.alpha_composite(overlay)
    flat = Image.new("RGB", base.size, WHITE)
    flat.paste(base, mask=base.split()[-1])
    foot_h = 40
    out = Image.new("RGB", (flat.width, flat.height + foot_h), WHITE)
    out.paste(flat, (0, 0))
    draw = ImageDraw.Draw(out)
    draw.line((0, flat.height, flat.width, flat.height), fill=INDIGO, width=3)
    small = ImageFont.truetype(FONT_REG, 16)
    draw.text((16, flat.height + 10), "Computer Science By Grace.CS  ·  csbygrace.com", font=small, fill=INDIGO)
    label = "Page %d of %d" % (page_no, page_count)
    tw = draw.textlength(label, font=small)
    draw.text((flat.width - tw - 16, flat.height + 10), label, font=small, fill=INDIGO)
    return out


class Book:
    def __init__(self, kicker, title):
        self.kicker = kicker
        self.title = title
        self.pages = []
        self.font_b = ImageFont.truetype(FONT, 28)
        self.font_h = ImageFont.truetype(FONT, 24)
        self.font_body = ImageFont.truetype(FONT_REG, 21)
        self.font_small = ImageFont.truetype(FONT_REG, 18)
        self.font_bold = ImageFont.truetype(FONT, 21)
        self.font_code = ImageFont.truetype(FONT_MONO, 17)
        self.font_th = ImageFont.truetype(FONT, 16)
        self.font_td = ImageFont.truetype(FONT_REG, 16)
        self._new_page()

    def _new_page(self):
        im = Image.new("RGB", (W, H), WHITE)
        self.im = im
        self.draw = ImageDraw.Draw(im)
        self.pages.append(im)
        self.y = HEADER_H + 28
        self._header()

    def _header(self):
        d = self.draw
        d.rectangle((0, 0, W, HEADER_H), fill=INDIGO)
        d.rectangle((0, HEADER_H - 6, W, HEADER_H), fill=AMBER)
        small = ImageFont.truetype(FONT_REG, 16)
        d.text((MARGIN, 22), self.kicker, font=small, fill=(232, 230, 255))
        d.text((MARGIN, 54), self.title, font=self.font_b, fill=WHITE)

    def number_pages(self):
        total = len(self.pages)
        small = ImageFont.truetype(FONT, 16)
        for i, im in enumerate(self.pages, start=1):
            label = "Page %d of %d" % (i, total)
            d = ImageDraw.Draw(im)
            tw = d.textlength(label, font=small)
            d.rectangle((W - MARGIN - tw - 8, 18, W - MARGIN + 8, 46), fill=INDIGO)
            d.text((W - MARGIN - tw, 22), label, font=small, fill=WHITE)

    def ensure(self, height):
        if self.y + height > H - BOTTOM:
            self._new_page()

    def _wrap(self, text, font, width):
        words = text.split()
        if not words:
            return [""]
        lines = []
        cur = words[0]
        for word in words[1:]:
            trial = cur + " " + word
            if self.draw.textlength(trial, font=font) <= width:
                cur = trial
            else:
                lines.append(cur)
                cur = word
        lines.append(cur)
        return lines

    def h2(self, text):
        self.ensure(200)
        self.y += 8
        self.draw.text((MARGIN, self.y), text, font=self.font_h, fill=INDIGO)
        self.y += 36
        self.draw.line((MARGIN, self.y, MARGIN + 220, self.y), fill=AMBER, width=3)
        self.y += 16

    def p(self, text):
        lines = self._wrap(text, self.font_body, CONTENT_W)
        self.ensure(len(lines) * 30 + 8)
        for line in lines:
            self.draw.text((MARGIN, self.y), line, font=self.font_body, fill=TEXT)
            self.y += 30
        self.y += 10

    def bullets(self, items):
        for item in items:
            lines = self._wrap(item, self.font_body, CONTENT_W - 28)
            self.ensure(len(lines) * 30 + 4)
            self.draw.ellipse((MARGIN, self.y + 8, MARGIN + 8, self.y + 16), fill=INDIGO)
            for i, line in enumerate(lines):
                self.draw.text((MARGIN + 22, self.y), line, font=self.font_body, fill=TEXT)
                self.y += 30
            self.y += 4
        self.y += 8

    def callout(self, title, text):
        lines = self._wrap(text, self.font_small, CONTENT_W - 36)
        height = 42 + len(lines) * 26 + 16
        self.ensure(height + 8)
        box = (MARGIN, self.y, W - MARGIN, self.y + height)
        self.draw.rounded_rectangle(box, radius=12, fill=AMBER_SOFT)
        self.draw.rectangle((MARGIN, self.y, MARGIN + 8, self.y + height), fill=AMBER)
        self.draw.text((MARGIN + 22, self.y + 12), title, font=self.font_bold, fill=INDIGO)
        yy = self.y + 42
        for line in lines:
            self.draw.text((MARGIN + 22, yy), line, font=self.font_small, fill=TEXT)
            yy += 26
        self.y += height + 16

    def code(self, text, caption=None):
        raw = text.strip("\n").split("\n")
        line_h = 24
        pad = 16
        cap_h = 28 if caption else 0
        usable = H - BOTTOM - (HEADER_H + 28)
        max_lines = max(1, (usable - cap_h - 2 * pad) // line_h)
        start = 0
        first = True
        while start < len(raw):
            remaining = len(raw) - start
            cap = cap_h if first else 0
            # Keep a block that fits on one page together, instead of splitting it.
            if remaining <= max_lines:
                need = remaining * line_h + 2 * pad + cap
                if self.y + need > H - BOTTOM:
                    self._new_page()
            room_lines = (H - BOTTOM - self.y - cap - 2 * pad) // line_h
            if room_lines < 6 and remaining > room_lines:
                self._new_page()
                cap = cap_h if first else 0
                room_lines = (H - BOTTOM - self.y - cap - 2 * pad) // line_h
            take = max(1, min(remaining, room_lines, max_lines))
            if first and caption:
                self.draw.text((MARGIN, self.y), caption, font=self.font_bold, fill=INDIGO)
                self.y += cap_h
                first = False
            chunk = raw[start:start + take]
            block_h = len(chunk) * line_h + 2 * pad
            self.draw.rounded_rectangle(
                (MARGIN, self.y, W - MARGIN, self.y + block_h), radius=10, fill=CODE_BG
            )
            yy = self.y + pad - 2
            for line in chunk:
                self.draw.text((MARGIN + 16, yy), line, font=self.font_code, fill=TEXT)
                yy += line_h
            self.y += block_h + 14
            start += take

    def table(self, headers, rows, aligns=None):
        cols = len(headers)
        col_w = CONTENT_W / cols
        pad_x, pad_y = 8, 7

        def cell_lines(text, font, width):
            return self._wrap(str(text), font, width - 2 * pad_x)

        def row_height(values, font):
            heights = []
            for i, value in enumerate(values):
                lines = cell_lines(value, font, col_w)
                heights.append(len(lines) * 22 + 2 * pad_y)
            return max(heights)

        def draw_row(values, font, fill, color, y):
            h = row_height(values, font)
            self.draw.rectangle((MARGIN, y, W - MARGIN, y + h), fill=fill)
            for i, value in enumerate(values):
                x = MARGIN + i * col_w
                lines = cell_lines(value, font, col_w)
                yy = y + pad_y
                for line in lines:
                    self.draw.text((x + pad_x, yy), line, font=font, fill=color)
                    yy += 22
            self.draw.line((MARGIN, y + h, W - MARGIN, y + h), fill=LINE, width=1)
            return h

        header_h = row_height(headers, self.font_th)
        self.ensure(header_h + 40)
        self.y += draw_row(headers, self.font_th, INDIGO, WHITE, self.y)
        for r, row in enumerate(rows):
            rh = row_height(row, self.font_td)
            if self.y + rh > H - BOTTOM:
                self._new_page()
                self.y += draw_row(headers, self.font_th, INDIGO, WHITE, self.y)
            fill = WHITE if r % 2 == 0 else INDIGO_SOFT
            self.y += draw_row(row, self.font_td, fill, TEXT, self.y)
        self.y += 16


def bubble_rows(data):
    a = data[:]
    rows = []
    n = len(a)
    for pass_n in range(1, n):
        for i in range(0, n - 1):
            left, right = a[i], a[i + 1]
            swap = left > right
            if swap:
                a[i], a[i + 1] = a[i + 1], a[i]
            rows.append([str(pass_n), str(i), "%s , %s" % (left, right), "yes" if swap else "no", " ".join(map(str, a))])
    assert a == sorted(data)
    return rows


def insertion_rows(data):
    a = data[:]
    rows = []
    for i in range(1, len(a)):
        value = a[i]
        j = i - 1
        snapshot = " ".join(map(str, a))
        while j >= 0 and a[j] > value:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = value
        rows.append([str(i), str(value), snapshot, " ".join(map(str, a))])
    assert a == sorted(data)
    return rows


def linear_rows(data, target):
    rows = []
    found = -1
    for i, value in enumerate(data):
        hit = value == target
        rows.append([str(i), str(value), "yes" if hit else "no"])
        if hit:
            found = i
            break
    return rows, found


def binary_rows(data, target):
    rows = []
    lower, upper = 0, len(data) - 1
    found = -1
    while found == -1 and lower <= upper:
        mid = (lower + upper) // 2
        value = data[mid]
        if value == target:
            decision = "equal, found"
            found = mid
            rows.append([str(lower), str(upper), str(mid), str(value), decision])
        elif value < target:
            rows.append([str(lower), str(upper), str(mid), str(value), "too small, Lower = Mid + 1"])
            lower = mid + 1
        else:
            rows.append([str(lower), str(upper), str(mid), str(value), "too big, Upper = Mid - 1"])
            upper = mid - 1
    return rows, found


def week1(book):
    book.h2("What these pages add")
    book.p("The Week 1 slides are the checklists: the translation table, the skeletons and the mistakes to avoid. These pages walk one complete program at a time. Read a paragraph, then the pseudocode, then the Python, and check that you can say why each line is there before you type it.")
    book.p("Paper 4 is a practical paper, usually 2 hours 30 minutes and 75 marks. A typical question is built from many 1-mark points. The mark is given for a checkable feature of your code or of your evidence, not for a program that merely “works”. If the evidence document does not contain the code or the screenshot the question named, that mark is not awarded.")
    book.callout(
        "One mark, one checkable point",
        "A function that returns the average of an array is often several marks: the header and parameters, the running total starting at 0, the loop that visits every element, the division by the number of elements, and the RETURN. Miss the return and you can lose the mark even though the average was calculated.",
    )
    book.h2("How to present evidence")
    book.p("The evidence document is the only thing the examiner marks. Build the habit on every practice question, not only on the timed paper.")
    book.bullets([
        "Type your name, centre number and candidate number into the header before you write any code.",
        "Save the file as evidence_ followed by your centre number and candidate number, for example evidence_zz999_9999.",
        "Paste program code as text into the cell named in the question. A screenshot of code is harder to read and can cost the mark.",
        "Use a screenshot only when the question asks for output or a test run. Every input you typed, and the output, must be visible without zooming.",
        "If the question says the filename must be visible, include the title bar or the editor tab in the shot.",
        "Save the evidence document about every 10 minutes. A crash with no save is a lost question.",
    ])
    book.h2("A complete program, line by line")
    book.p("Task, written for practice and not taken from a past paper. A club stores one whole-number attendance on each line of a text file. Write a function TotalAttendance(FileName) that reads every line, adds the numbers, and returns the total. If the file cannot be opened, output a message and return 0.")
    book.p("Decide the pieces before you type. The file name arrives as a parameter, so the function must not contain a fixed name such as \"club.txt\" except in the main program that calls it. The total must start at 0 or the first addition is added to whatever was already in memory. The loop must stop at the end of the file. The return is a separate mark from the calculation.")
    book.code(
        """FUNCTION TotalAttendance(FileName : STRING) RETURNS INTEGER
  DECLARE Total : INTEGER
  DECLARE Line : STRING
  Total ← 0
  TRY
    OPENFILE FileName FOR READ
    Line ← READFILE(FileName)          // one line, including the newline
    WHILE Line <> ""                   // "" means end of file
      Total ← Total + INT(Line)        // the line, as a whole number
      Line ← READFILE(FileName)
    ENDWHILE
    CLOSEFILE FileName
  CATCH
    OUTPUT "The file could not be opened"
  ENDTRY
  RETURN Total
ENDFUNCTION""",
        "Pseudocode",
    )
    book.p("OPENFILE, the loop and CLOSEFILE sit inside TRY. If the open fails, CLOSEFILE must not run: there is no file to close. The next read returns an empty string only when the file has ended. A blank line stored in the file is a newline, which is not an empty string, so the loop does not treat it as the end. The test comes before INT, so the end of the file is never converted.")
    book.code(
        """def TotalAttendance(FileName):
    Total = 0
    try:
        File = open(FileName, "r")
        Line = File.readline()
        while Line != "":
            Total = Total + int(Line.strip())
            Line = File.readline()
        File.close()
    except IOError:
        print("The file could not be opened")
    return Total

print(TotalAttendance("club.txt"))""",
        "Python for the same function",
    )
    book.p("Walk the Python against a file whose lines are 12, 7 and 15. Total starts at 0. The first readline returns \"12\\n\", strip makes \"12\", int makes 12, Total becomes 12. The same happens for 7 (Total 19) and 15 (Total 34). The next readline returns \"\", the loop stops, the file is closed, and 34 is returned. The main program prints that return value. Nothing inside the function prints the total, because the question said return, not output.")
    book.h2("Two ways a file task fails")
    book.p("IOError (the file is missing or cannot be opened) and ValueError (a line is not a whole number) are different failures. Use the exception the question names. Do not add extra handlers you were not asked for, and do not leave the handler empty.")
    book.code(
        """def TotalScores(FileName):
    Total = 0
    try:
        File = open(FileName, "r")
        Line = File.readline()
        while Line != "":
            Total = Total + int(Line.strip())
            Line = File.readline()
        File.close()
    except IOError:
        print("The file could not be opened")
    except ValueError:
        print("A line was not a whole number")
    return Total""",
        "Both failures, only if the question asks for both",
    )
    book.bullets([
        "Missing file: open raises IOError, the loop never runs, close is not attempted, the message is printed, and Total (still 0) is returned.",
        "A line such as n/a: int raises ValueError. Lines before it have already been added. close is skipped because it sits after the conversion that failed. That is acceptable when the question puts the whole read in one TRY. Do not move close to after the EXCEPT: it would run even when open failed.",
        "A fixed filename inside the function, when the question passed FileName, loses the parameter mark.",
    ])
    book.h2("Writing a file")
    book.p("Writing is the same shape in reverse. Open for write (this replaces the file) or append (this adds to the end). Write one item per line, then close. The mode is a mark. Using write when the question said append wipes the file the earlier parts created.")
    book.code(
        """def SaveNames(FileName, Names):
    try:
        File = open(FileName, "w")
        for Name in Names:
            File.write(Name + "\\n")
        File.close()
    except IOError:
        print("The file could not be written")""",
        "One name on each line",
    )
    book.p("\"\\n\" is the newline. Without it, every name is glued into a single line and a later read-back will not split them. write does not add a newline for you.")
    book.h2("Records")
    book.p("A record is several fields stored as one item, such as a name and a score. In pseudocode it is a TYPE. In Python a small class with ordinary attributes is the usual match, as long as the question has not asked for private attributes. Private attributes, getters and inheritance belong to the Week 4 notes. Here the fields can be read directly.")
    book.code(
        """TYPE Member
  DECLARE Name : STRING
  DECLARE Score : INTEGER
ENDTYPE

DECLARE Team : ARRAY[0:2] OF Member
Team[0].Name ← "Amina"
Team[0].Score ← 12""",
        "Pseudocode record",
    )
    book.code(
        """class Member:
    def __init__(self):
        self.Name = ""      # STRING
        self.Score = 0      # INTEGER

Team = [Member() for i in range(3)]
Team[0].Name = "Amina"
Team[0].Score = 12""",
        "Python record, fields not private",
    )
    book.p("Create every element before you store into it. Team[0].Name fails if Team[0] was never constructed. A comment on each attribute is worth including in Python because the question often says “include attribute declarations using comments”.")
    book.h2("Marks for a file question")
    book.table(
        ["Point the examiner can see", "Where it must be"],
        [
            ["Function header and the filename parameter", "The first line of the function"],
            ["Total set to 0 before the loop", "Before any line is read"],
            ["Open, read and close inside the same try", "Not close after the except"],
            ["Loop stops on an empty read", "while Line != \"\""],
            ["strip before int, so the newline is not part of the number", "Inside the loop"],
            ["A message that says what failed", "The except block, not a bare except"],
            ["return Total, and the caller stores or prints it", "Last line of the function, and the main program"],
            ["Code pasted as text into the named cell", "The evidence document"],
        ],
    )
    book.h2("Mistakes that drop marks")
    book.bullets([
        "Reading the file with a fixed name after the question gave you a parameter.",
        "Forgetting strip, so int(\"12\\n\") may still work in Python, but a split of \"12,Amina\\n\" keeps the newline on the second field.",
        "Printing the result inside a function that was asked to return it. Output and return are different marks.",
        "Opening in write mode when a later part needs the lines already stored. Use append when the question says add to the file.",
        "A screenshot of the editor instead of pasted code, or a test-run shot that crops the input.",
    ])
    book.callout(
        "Before you leave a file question",
        "Say the data flow out loud: parameter to open, line to strip, strip to int, int into the total, total returned, return value used by main. If you cannot point at the line for each of those, a mark is still missing.",
    )


def week2(book):
    book.h2("What an ADT question is asking")
    book.p("Paper 4 does not ask you to invent a stack. It describes the array, the pointers and the initial values, then asks for one operation at a time: push, pop, enqueue, dequeue, add a node, delete a node, or insert into a tree. Use those names and those initial values. A correct stack that starts Top at 0 when the question set it to -1 does not match the mark scheme.")
    book.p("The slides give the skeletons. These pages show the same operations changing the array, row by row, so you can check your own trace before you paste the code.")
    book.h2("Stack")
    book.p("A stack is last in, first out. TopOfStack is the index of the last value pushed. An empty stack has TopOfStack = -1, not 0. It is full when TopOfStack = Size - 1. Push stores at the next index. Pop reads that index and then moves the pointer back. The old value can stay in the array; it is no longer in the stack because the pointer has moved.")
    book.code(
        """Size = 4
Stack = [-1] * Size
TopOfStack = -1

def Push(Item):
    global TopOfStack
    if TopOfStack == Size - 1:
        print("Stack full")
    else:
        TopOfStack = TopOfStack + 1
        Stack[TopOfStack] = Item

def Pop():
    global TopOfStack
    if TopOfStack == -1:
        print("Stack empty")
        return -1
    else:
        Item = Stack[TopOfStack]
        TopOfStack = TopOfStack - 1
        return Item""",
        "Python stack, Size 4",
    )
    book.p("Trace of Push 5, Push 8, Push 3, Pop, Pop, Push 9. After the two pops, index 2 still holds 3, but TopOfStack is 0, so 3 is not in the stack. Push 9 overwrites index 1.")
    book.table(
        ["Call", "TopOfStack after", "Returned", "Array (index 0 to 3)"],
        [
            ["Push 5", "0", "—", "5  -1  -1  -1"],
            ["Push 8", "1", "—", "5  8  -1  -1"],
            ["Push 3", "2", "—", "5  8  3  -1"],
            ["Pop", "1", "3", "5  8  3  -1"],
            ["Pop", "0", "8", "5  8  3  -1"],
            ["Push 9", "1", "—", "5  9  3  -1"],
        ],
    )
    book.callout(
        "Full and empty",
        "Full is TopOfStack == Size - 1. For Size 4 that is 3, not 4. Empty is TopOfStack == -1. Candidates lose the mark by testing TopOfStack == Size, which is an index the array does not have.",
    )
    book.h2("Linear queue")
    book.p("A linear queue is first in, first out. Head is the index of the next item to leave. Tail is the index of the last item that joined. This version does not reuse the slots at the front. After Head moves on, those slots are abandoned, so the queue can report full while index 0 is unused. That is why the circular queue exists. Do not “fix” a linear queue by wrapping unless the question says circular.")
    book.code(
        """Size = 4
Queue = [-1] * Size
Head = -1
Tail = -1

def Enqueue(Item):
    global Head, Tail
    if Tail == Size - 1:
        print("Queue full")
    else:
        Tail = Tail + 1
        Queue[Tail] = Item
        if Head == -1:
            Head = 0

def Dequeue():
    global Head, Tail
    if Head == -1 or Head > Tail:
        print("Queue empty")
        return -1
    Item = Queue[Head]
    Head = Head + 1
    if Head > Tail:
        Head = -1
        Tail = -1
    return Item""",
        "Linear queue that does not wrap",
    )
    book.p("Enqueue A, Enqueue B, Dequeue, Enqueue C, Enqueue D, Enqueue E. E is rejected because Tail is already Size - 1, even though index 0 no longer belongs to the queue.")
    book.table(
        ["Call", "Head", "Tail", "Returned", "Array"],
        [
            ["start", "-1", "-1", "—", "-1 -1 -1 -1"],
            ["Enqueue A", "0", "0", "—", "A -1 -1 -1"],
            ["Enqueue B", "0", "1", "—", "A B -1 -1"],
            ["Dequeue", "1", "1", "A", "A B -1 -1"],
            ["Enqueue C", "1", "2", "—", "A B C -1"],
            ["Enqueue D", "1", "3", "—", "A B C D"],
            ["Enqueue E", "1", "3", "full", "A B C D"],
        ],
    )
    book.p("This trace never removes the last item. When it does, Head moves past Tail and both pointers go back to -1, so the next enqueue starts at index 0 again. Resetting only Head would store the next item further along the array and then dequeue the old value at index 0.")
    book.h2("Circular queue")
    book.p("A circular queue reuses the abandoned slots. Head is the next item to leave. Tail is the next free slot. A counter is the clean way to tell full from empty: empty when Count is 0, full when Count is Size. The pointers move with MOD Size, which in Python is % .")
    book.code(
        """Size = 4
Queue = [-1] * Size
Head = 0
Tail = 0
Count = 0

def Enqueue(Item):
    global Tail, Count
    if Count == Size:
        print("Queue full")
    else:
        Queue[Tail] = Item
        Tail = (Tail + 1) % Size
        Count = Count + 1

def Dequeue():
    global Head, Count
    if Count == 0:
        print("Queue empty")
        return -1
    Item = Queue[Head]
    Head = (Head + 1) % Size
    Count = Count - 1
    return Item""",
        "Circular queue, Tail is the next free slot",
    )
    book.p("The same values as the linear trace, plus one more enqueue that now fits because index 0 is free again. After Enqueue D, Tail wraps to 0. Enqueue E stores at index 0.")
    book.table(
        ["Call", "Head", "Tail", "Count", "Returned", "Array"],
        [
            ["Enqueue A", "0", "1", "1", "—", "A -1 -1 -1"],
            ["Enqueue B", "0", "2", "2", "—", "A B -1 -1"],
            ["Enqueue C", "0", "3", "3", "—", "A B C -1"],
            ["Dequeue", "1", "3", "2", "A", "A B C -1"],
            ["Enqueue D", "1", "0", "3", "—", "A B C D"],
            ["Enqueue E", "1", "1", "4", "—", "E B C D"],
            ["Enqueue F", "1", "1", "4", "full", "E B C D"],
        ],
    )
    book.callout(
        "Use the question’s pointers",
        "Some questions use HeadPointer, TailPointer and NumberOfItems with different starting values, or they treat Tail as the last used slot rather than the next free slot. Copy the identifiers and the starting values from the question, then apply the rule you were given. The trace above matches the code in the block, not every variant.",
    )
    book.h2("Linked list in an array")
    book.p("Each slot is a node: a data field and a NextNode index. -1 means no next node. StartPointer is the first node of the list, or -1 if the list is empty. FreePointer is the first spare slot. The spare slots are themselves linked, so deleting a node returns it to the free list instead of leaving a hole you cannot reuse.")
    book.p("Setup for five slots. NextNode of i points at i + 1, and the last points at -1. Data is empty. StartPointer is -1. FreePointer is 0.")
    book.code(
        """def AddAtEnd(NewData):
    global StartPointer, FreePointer
    if FreePointer == -1:
        print("List full")
        return
    NewNode = FreePointer
    FreePointer = Nodes[NewNode].NextNode   # take a spare slot
    Nodes[NewNode].Data = NewData
    Nodes[NewNode].NextNode = -1            # it will be the last node
    if StartPointer == -1:
        StartPointer = NewNode
    else:
        Current = StartPointer
        while Nodes[Current].NextNode != -1:
            Current = Nodes[Current].NextNode
        Nodes[Current].NextNode = NewNode""",
        "Add at the end",
    )
    book.p("Add \"cat\", \"dog\", then \"ant\". FreePointer walks forward. StartPointer stays on cat. Each new node is linked from the current last node.")
    book.table(
        ["After", "Start", "Free", "Node 0", "Node 1", "Node 2"],
        [
            ["setup", "-1", "0", "· → 1", "· → 2", "· → 3"],
            ["add cat", "0", "1", "cat → -1", "· → 2", "· → 3"],
            ["add dog", "0", "2", "cat → 1", "dog → -1", "· → 3"],
            ["add ant", "0", "3", "cat → 1", "dog → 2", "ant → -1"],
        ],
    )
    book.p("Delete \"dog\". Walk until Current’s data is dog, remembering the previous node. The previous node’s NextNode skips dog and points at ant. Dog’s NextNode is set to the old free list, and FreePointer becomes dog’s index so the slot can be reused.")
    book.table(
        ["Step", "Previous", "Current", "Change"],
        [
            ["start walk", "-1", "0 (cat)", "cat is not dog, so Previous becomes 0"],
            ["next node", "0", "1 (dog)", "found the node to delete"],
            ["bypass it", "0", "1", "Node 0 NextNode changes from 1 to 2"],
            ["return the slot", "0", "1", "Node 1 NextNode becomes old Free (3); Free becomes 1"],
        ],
    )
    book.p("The list is now cat → ant. Output by following StartPointer until -1 prints cat then ant. dog is still stored at index 1, but nothing in the live list points at it.")
    book.h2("Binary tree in a 2D array")
    book.p("Each row is [Left, Data, Right]. -1 means there is no child. The first value stored becomes the root. A smaller value goes left. A greater value goes right. Equal values are not used in this example; if a question says what to do with a duplicate, follow that rule.")
    book.p("Insert 5, then 2, then 8, then 1, then 3. The next free row is always the next index, because this version never deletes.")
    book.table(
        ["Insert", "Walk", "Row written", "Pointer set"],
        [
            ["5", "tree empty", "0: [-1, 5, -1]", "Root = 0"],
            ["2", "2 < 5, left is empty", "1: [-1, 2, -1]", "Row 0 left = 1"],
            ["8", "8 > 5, right is empty", "2: [-1, 8, -1]", "Row 0 right = 2"],
            ["1", "1 < 5, then 1 < 2, left empty", "3: [-1, 1, -1]", "Row 1 left = 3"],
            ["3", "3 < 5, then 3 > 2, right empty", "4: [-1, 3, -1]", "Row 1 right = 4"],
        ],
    )
    book.p("In-order traversal visits left, then the data, then right. Following that on this tree prints 1, 2, 3, 5, 8, which is the sorted order. Pre-order would print the data before the children (5, 2, 1, 3, 8). Post-order would print the children before the data (1, 3, 2, 8, 5). The question names the order. Use that one.")
    book.code(
        """def InOrder(Index):
    if Index != -1:
        InOrder(Tree[Index][0])     # left
        print(Tree[Index][1])       # data
        InOrder(Tree[Index][2])     # right

InOrder(0)""",
        "In-order, root index 0",
    )
    book.h2("Marks and mistakes")
    book.bullets([
        "Initialise every array element and every pointer to the values in the question, including -1 for unused nodes.",
        "Full and empty tests use the pointer values you were given. Off-by-one here is a lost mark, not a style point.",
        "Pop, dequeue and delete must change the pointer. Returning the value and leaving the pointer still loses the structure mark.",
        "On a linked list, the free list must be updated when you take a node and when you give one back.",
        "On a tree, set the parent’s left or right pointer to the new row. Storing the row and forgetting the pointer leaves an unreachable node.",
        "Paste each operation into the evidence cell for that part. A working main program does not award the marks for a subroutine you did not paste.",
    ])


def week3(book):
    book.h2("What a trace table is for")
    book.p("A trace table is one row each time a value you care about changes, with a column for each of those values. It is how you check a sort or a search before you trust the screenshot. The Week 3 slides show the skeletons and ask you to trace as a drill. These pages are the finished tables for one small set of data, with the pseudocode and the Python that produce them.")
    book.p("The array used throughout the sorts is [4, 2, 7, 1]. It is short enough to finish by hand in an exam and long enough to need more than one pass.")
    book.h2("Bubble sort")
    book.p("Compare each pair of neighbours. If they are out of order, swap them. One pass moves the largest unsorted value to the end. The next pass does not need to look at that end, but the simple version below still runs the inner loop to Length - 2 every time. That version matches the usual mark scheme. An early stop when a pass makes no swaps is only needed when the question asks for it.")
    book.code(
        """PROCEDURE BubbleSort(Data : ARRAY OF INTEGER, Length : INTEGER)
  DECLARE Pass, i, Temp : INTEGER
  FOR Pass ← 1 TO Length - 1
    FOR i ← 0 TO Length - 2
      IF Data[i] > Data[i + 1] THEN
        Temp ← Data[i]
        Data[i] ← Data[i + 1]
        Data[i + 1] ← Temp
      ENDIF
    NEXT i
  NEXT Pass
ENDPROCEDURE""",
        "Pseudocode, ascending",
    )
    book.code(
        """def BubbleSort(Data):
    for Pass in range(1, len(Data)):
        for i in range(0, len(Data) - 1):
            if Data[i] > Data[i + 1]:
                Temp = Data[i]
                Data[i] = Data[i + 1]
                Data[i + 1] = Temp
    return Data""",
        "Python",
    )
    book.p("FOR i ← 0 TO Length - 2 includes Length - 2. In Python that is range(0, len(Data) - 1), because the stop value of range is excluded. range(0, 3) on a length-4 array gives i = 0, 1, 2.")
    rows = bubble_rows([4, 2, 7, 1])
    book.table(["Pass", "i", "Pair compared", "Swap", "Array after the comparison"], rows)
    book.p("After pass 1 the 7 is at the end. After pass 2 the 4 has moved right. After pass 3 the array is sorted. Pass 3 still does the last comparisons; they do not swap. That is correct for this version.")
    book.h2("Insertion sort")
    book.p("The left-hand part of the array is kept sorted. Take the next value out, shift larger sorted values one place right, and put the value into the gap. There is one insertion for each index from 1 to the end. This is the shifting version, not a bubble swap. Questions that say “insertion sort” expect the shift.")
    book.code(
        """PROCEDURE InsertionSort(Data : ARRAY OF INTEGER, Length : INTEGER)
  DECLARE i, j, Value : INTEGER
  FOR i ← 1 TO Length - 1
    Value ← Data[i]
    j ← i - 1
    WHILE j >= 0 AND Data[j] > Value
      Data[j + 1] ← Data[j]
      j ← j - 1
    ENDWHILE
    Data[j + 1] ← Value
  NEXT i
ENDPROCEDURE""",
        "Pseudocode, ascending",
    )
    book.code(
        """def InsertionSort(Data):
    for i in range(1, len(Data)):
        Value = Data[i]
        j = i - 1
        while j >= 0 and Data[j] > Value:
            Data[j + 1] = Data[j]
            j = j - 1
        Data[j + 1] = Value
    return Data""",
        "Python",
    )
    book.table(
        ["i", "Value taken", "Array before this insertion", "Array after"],
        insertion_rows([4, 2, 7, 1]),
    )
    book.p("When Value is 1, the sorted side is 2, 4, 7. Each of those is greater than 1, so each shifts right: the array passes through 2 4 7 7, then 2 4 4 7, then 2 2 4 7, and 1 is written at index 0. j ends at -1, so the write index is j + 1 = 0. Forgetting to store Value back is the usual lost mark: the hole is left holding a copy of the neighbour.")
    book.h2("Linear search")
    book.p("Start at index 0 and compare one element at a time until you find the target or you run out of elements. The data does not need to be sorted. Return the index, or -1 if it is not there. Returning TRUE, or returning the value itself, loses the mark when the question asked for the index.")
    book.code(
        """FUNCTION LinearSearch(Data : ARRAY OF INTEGER, Length : INTEGER, Target : INTEGER) RETURNS INTEGER
  DECLARE i : INTEGER
  FOR i ← 0 TO Length - 1
    IF Data[i] = Target THEN
      RETURN i
    ENDIF
  NEXT i
  RETURN -1
ENDFUNCTION""",
        "Pseudocode",
    )
    found_rows, found_at = linear_rows([4, 2, 7, 1], 7)
    missing_rows, missing_at = linear_rows([4, 2, 7, 1], 9)
    book.p("Search for 7. The function returns on the first match, so there is no row for index 3.")
    book.table(["i", "Data[i]", "Equal to 7?"], found_rows)
    book.p("Returned index: %d. Search for 9, which is not in the array. Every element is compared, then the function returns %d." % (found_at, missing_at))
    book.table(["i", "Data[i]", "Equal to 9?"], missing_rows)
    book.h2("Binary search")
    book.p("Binary search only works on sorted data. Keep a Lower index and an Upper index. Mid is (Lower + Upper) DIV 2, which is integer division: the Python operator is //. If the middle value is too small, the target can only be to the right, so Lower becomes Mid + 1. If it is too big, Upper becomes Mid - 1. Stop when the value is found or when Lower passes Upper.")
    book.code(
        """FUNCTION BinarySearch(Data, Length, Target) RETURNS INTEGER
  DECLARE Lower, Upper, Mid, Found : INTEGER
  Found ← -1
  Lower ← 0
  Upper ← Length - 1
  WHILE Found = -1 AND Lower <= Upper
    Mid ← (Lower + Upper) DIV 2
    IF Data[Mid] = Target THEN
      Found ← Mid
    ELSE
      IF Data[Mid] < Target THEN
        Lower ← Mid + 1
      ELSE
        Upper ← Mid - 1
      ENDIF
    ENDIF
  ENDWHILE
  RETURN Found
ENDFUNCTION""",
        "Iterative pseudocode",
    )
    book.p("Data must already be sorted. The array is [1, 3, 5, 7, 9, 11]. Search for 7.")
    brows, bat = binary_rows([1, 3, 5, 7, 9, 11], 7)
    book.table(["Lower", "Upper", "Mid", "Data[Mid]", "Decision"], brows)
    book.p("Returned index: %d. The same function searching for 4, which is absent, ends with Lower greater than Upper and returns -1. Do not return Mid when the value was not equal: Mid is only the answer on the equal row." % bat)
    mrows, mat = binary_rows([1, 3, 5, 7, 9, 11], 4)
    book.table(["Lower", "Upper", "Mid", "Data[Mid]", "Decision"], mrows)
    book.p("Not found, return %d." % mat)
    book.h2("Recursion")
    book.p("A recursive subroutine calls itself. It needs three things or it is not an answer: a parameter that gets closer to the stop case on every call, a base case that does not call itself, and a call that uses the value the deeper call returns. Missing the base case is an infinite recursion. The program does not finish, and the screenshot has no output.")
    book.code(
        """FUNCTION Factorial(N : INTEGER) RETURNS INTEGER
  IF N = 0 THEN
    RETURN 1
  ELSE
    RETURN N * Factorial(N - 1)
  ENDIF
ENDFUNCTION""",
        "Pseudocode",
    )
    book.code(
        """def Factorial(N):
    if N == 0:
        return 1
    else:
        return N * Factorial(N - 1)""",
        "Python",
    )
    book.p("Factorial(4) does not multiply until the base case has returned. Each call waits.")
    book.table(
        ["Call waiting", "Waiting to compute", "What it receives back"],
        [
            ["Factorial(4)", "4 * Factorial(3)", "4 * 6 = 24"],
            ["Factorial(3)", "3 * Factorial(2)", "3 * 2 = 6"],
            ["Factorial(2)", "2 * Factorial(1)", "2 * 1 = 2"],
            ["Factorial(1)", "1 * Factorial(0)", "1 * 1 = 1"],
            ["Factorial(0)", "base case, no further call", "returns 1"],
        ],
    )
    book.p("The same three rules turn the iterative binary search into a function that passes new bounds instead of changing them in a loop. The first call uses 0 and Length - 1. Each recursive call uses a smaller range.")
    book.code(
        """def BinarySearch(Data, Target, Lower, Upper):
    if Lower > Upper:
        return -1
    Mid = (Lower + Upper) // 2
    if Data[Mid] == Target:
        return Mid
    if Data[Mid] < Target:
        return BinarySearch(Data, Target, Mid + 1, Upper)
    return BinarySearch(Data, Target, Lower, Mid - 1)

# first call
print(BinarySearch([1, 3, 5, 7, 9, 11], 7, 0, 5))""",
        "Recursive binary search",
    )
    book.p("An iterative solution uses a loop and variables that change. A recursive solution uses parameters and a return. If the question says “using recursion”, a while loop does not score the recursion marks. If it says “using iteration”, a recursive function does not score them either. You can rewrite one as the other: the loop’s changing Lower and Upper become the parameters of the next call, and the base case becomes the loop condition failing.")
    book.h2("Marks and mistakes")
    book.bullets([
        "Sorts: the comparison direction. > sorts ascending. < sorts descending. The question says which.",
        "Bubble: three lines for a swap, using a temporary variable. Two assignments lose a value.",
        "Insertion: store Value before shifting, and write it back at j + 1 after the loop.",
        "Binary search: integer division, and Lower <= Upper so the last element can still be tested.",
        "Binary search on unsorted data returns the wrong index. Sort first if the question says to search a sorted array.",
        "Recursion: the recursive call must be on a simpler input, and the base case must return without calling again.",
        "Parallel arrays or records: when you swap or shift, move every field of that item, not only the key.",
    ])
    book.callout(
        "Evidence for an algorithm question",
        "Paste the subroutine as text. If the question asks for a test, the screenshot must show the data before and the data after, or the index that was returned. A shot of only the final sorted line, with the input scrolled away, does not show that you tested the case they named.",
    )


def week4(book):
    book.h2("What these pages add")
    book.p("The Week 4 slides show a class skeleton, getters, inheritance and containment. Polymorphism is named there and not explained, and encapsulation appears as a single line on the summary. These pages build one small hierarchy and say which line earns which kind of mark.")
    book.p("The classes below are original practice, not a past-paper question. A parcel has a tracking code and a weight. An express parcel is a parcel with a deadline. The main program must not touch the attributes directly.")
    book.h2("Encapsulation")
    book.p("Encapsulation means the attributes belong to the object and other code uses methods to reach them. In a Paper 4 class diagram the attributes are marked private. In Python, two underscores at the start of the name (self.__Tracking) make it private to the class. The main program then cannot write Box.__Tracking. It calls GetTracking or a setter.")
    book.p("A getter returns one attribute and takes no extra parameter besides self. A setter receives the new value and stores it. If the question does not ask for a setter, do not add one. If it says “all attributes private”, a public self.Tracking does not score the attribute mark.")
    book.code(
        """class Parcel:
    def __init__(self, Tracking, Weight):
        self.__Tracking = Tracking   # STRING
        self.__Weight = Weight       # REAL, kilograms

    def GetTracking(self):
        return self.__Tracking

    def GetWeight(self):
        return self.__Weight

    def SetWeight(self, Weight):
        self.__Weight = Weight

    def Describe(self):
        return self.__Tracking + " (" + str(self.__Weight) + " kg)" """,
        "Parcel: private attributes, getters, one setter, one method",
    )
    book.p("Line by line. __init__ is the constructor. It receives Tracking and Weight and stores them on this object. The comments declare the types, which Python questions often require. GetTracking returns the private tracking code and nothing else. Describe builds one string from the private fields and returns it. It does not print. Printing belongs in the main program, so the method can be reused.")
    book.p("Creating an object and using it:")
    book.code(
        """Box = Parcel("TZ100", 2.5)
print(Box.Describe())          # TZ100 (2.5 kg)
print(Box.GetWeight())         # 2.5
Box.SetWeight(3.0)
# Box.__Weight = 9             # not allowed from outside the class""",
        "Main program",
    )
    book.h2("Inheritance")
    book.p("An express parcel is a parcel. It inherits Tracking, Weight, the getters and Describe, and it adds a deadline. The child constructor must take the parent’s parameters as well as its own, and it must call the parent constructor. In Python that call is super().__init__(...). If you assign self.__Tracking in the child instead, the parent’s private attribute is a different variable and GetTracking, which lives on the parent, will not see it.")
    book.code(
        """class ExpressParcel(Parcel):
    def __init__(self, Tracking, Weight, Deadline):
        super().__init__(Tracking, Weight)
        self.__Deadline = Deadline          # STRING

    def GetDeadline(self):
        return self.__Deadline

    def Describe(self):
        Text = self.GetTracking()
        return Text + " EXPRESS by " + self.__Deadline""",
        "ExpressParcel inherits Parcel",
    )
    book.p("super().__init__(Tracking, Weight) runs Parcel’s constructor, so the private tracking code and weight exist. Only then does the child store Deadline. GetDeadline is new. Describe is defined again on the child. Inside the child, the parent’s private fields are hidden, so the new Describe uses GetTracking rather than self.__Tracking. self.__Tracking inside ExpressParcel would be a new name, not the parent’s.")
    book.h2("Polymorphism")
    book.p("Polymorphism here means the same method name does different work depending on which object it is called on. Parcel.Describe returns a tracking code and a weight. ExpressParcel.Describe returns a tracking code and a deadline. The caller does not choose a different function name. It calls Describe, and the object’s own method runs.")
    book.code(
        """Normal = Parcel("TZ100", 2.5)
Fast = ExpressParcel("TZ200", 1.0, "Thursday")
print(Normal.Describe())
print(Fast.Describe())
print(Fast.GetWeight())     # inherited, not rewritten""",
        "Same call, two behaviours",
    )
    book.table(
        ["Object", "Call", "Method that runs", "Result"],
        [
            ["Normal, a Parcel", "Describe()", "Parcel.Describe", "TZ100 (2.5 kg)"],
            ["Fast, an ExpressParcel", "Describe()", "ExpressParcel.Describe", "TZ200 EXPRESS by Thursday"],
            ["Fast, an ExpressParcel", "GetWeight()", "Parcel.GetWeight, inherited", "1.0"],
        ],
    )
    book.p("That is why the question tells you to override a method instead of inventing a new name such as DescribeExpress. A new name is not overriding, so the polymorphism mark is not there. GetWeight is not overridden, so the parent method is the one that runs. Inheritance is the “is a” relationship. Polymorphism is the overridden method. You can inherit without overriding anything; you have not shown polymorphism until a child method replaces a parent method and you call it.")
    book.h2("Containment")
    book.p("Containment is different from inheritance. A van is not a parcel. A van holds parcels. The van class stores an array of Parcel objects and a count of how many slots are used. It does not call super, because it does not inherit Parcel.")
    book.code(
        """class Van:
    def __init__(self):
        self.__Load = [None] * 10     # array of Parcel
        self.__Count = 0              # INTEGER

    def AddParcel(self, Item):
        if self.__Count == 10:
            return False
        self.__Load[self.__Count] = Item
        self.__Count = self.__Count + 1
        return True

    def ListLoad(self):
        Text = ""
        for i in range(0, self.__Count):
            Text = Text + self.__Load[i].Describe() + "\\n"
        return Text""",
        "A van contains parcels",
    )
    book.p("ListLoad calls Describe on each object. If one of them is an ExpressParcel, the express version runs. The van does not need to know which. That is the polymorphism from the previous section, used by a containing class. Create every slot before you use the array. None times 10 gives ten empty slots; AddParcel fills them from index 0.")
    book.h2("From a class table to code")
    book.p("Questions show a table: identifier, type, description. Turn each row into one decision.")
    book.bullets([
        "A class name in the table is the class line. Spell it exactly.",
        "Each attribute becomes a private assignment in the constructor, with a comment for the type.",
        "The constructor’s parameters are the values the question says are passed in, in that order. Do not invent extra parameters.",
        "A method row becomes a def with self and the parameters listed. If it says “returns”, use return. If it says “outputs”, use print.",
        "“Inherits” means the class name in brackets and a super().__init__ call. “Overrides” means a method with the same name as the parent.",
        "The main program creates the objects with the test data in the question, then calls the methods. The test data is part of the evidence.",
    ])
    book.h2("Marks and evidence")
    book.table(
        ["What is being marked", "What the examiner looks for"],
        [
            ["Class and attributes", "The exact class name, every attribute private, types commented"],
            ["Constructor", "Parameters in the right order, each stored, super call on a child"],
            ["Getter", "No extra parameter, returns that attribute only"],
            ["Setter", "Stores the parameter, does not return it unless asked"],
            ["Overridden method", "Same name as the parent, different result, uses getters for parent data"],
            ["Main program", "Objects built with the given test data, methods called, output visible"],
            ["Evidence", "Each part pasted into its own cell, code as text, screenshot only for the test run"],
        ],
    )
    book.h2("Mistakes")
    book.bullets([
        "Forgetting self on a method, or calling GetWeight() inside the class without self.",
        "Assigning the parent’s private attributes again in the child instead of calling super().__init__.",
        "A getter that prints, or a Describe method that prints, when the question said return a string.",
        "Overriding by using a new method name. The parent method is then still the one that runs.",
        "Leaving an array of objects uninitialised and then setting a field on an empty slot.",
        "One pasted block for the whole question. Marks are awarded per part, from the cell for that part.",
    ])
    book.callout(
        "Timing on the full paper",
        "About 1.8 minutes per mark is the whole 150 minutes spread over 75 marks. When a part says “declare the class and its constructor only”, stop there. Writing the other methods early spends time the later parts were going to award, and a mistake in an unasked method can break the constructor you already had. The Week 4 slides have the full exam-day routine. Use these pages for the class design itself.",
    )


def build_book(which):
    if which == "week1":
        book = Book("Computer Science By Grace.CS  ·  A Level 9618  ·  Paper 4", "Files, exceptions and evidence")
        week1(book)
    elif which == "week2":
        book = Book("Computer Science By Grace.CS  ·  A Level 9618  ·  Paper 4", "ADT operations and traces")
        week2(book)
    elif which == "week3":
        book = Book("Computer Science By Grace.CS  ·  A Level 9618  ·  Paper 4", "Sort, search and recursion traces")
        week3(book)
    elif which == "week4":
        book = Book("Computer Science By Grace.CS  ·  A Level 9618  ·  Paper 4", "Encapsulation, inheritance and polymorphism")
        week4(book)
    else:
        raise SystemExit(which)
    book.number_pages()
    return book


def main():
    # The trace helpers are checked as the pages are built. Run the asserts
    # once up front so a logic error fails before any image is written.
    assert bubble_rows([4, 2, 7, 1])[-1][-1] == "1 2 4 7"
    assert insertion_rows([4, 2, 7, 1])[-1][-1] == "1 2 4 7"
    assert linear_rows([4, 2, 7, 1], 7)[1] == 2
    assert linear_rows([4, 2, 7, 1], 9)[1] == -1
    assert binary_rows([1, 3, 5, 7, 9, 11], 7)[1] == 3
    assert binary_rows([1, 3, 5, 7, 9, 11], 4)[1] == -1

    catalog = json.loads(CATALOG.read_text())
    docs = catalog["docs"]
    PAGE_DIR.mkdir(parents=True, exist_ok=True)
    for doc_id, meta in DOCS.items():
        if doc_id in docs and not str(docs[doc_id].get("pages", [""])[0]).startswith(meta["file_prefix"]):
            raise SystemExit("doc id collision: " + doc_id)
        book = build_book(meta["build"])
        names, widths, heights = [], [], []
        # Remove pages this doc previously wrote.
        for old in PAGE_DIR.glob(meta["file_prefix"] + "*.webp"):
            old.unlink()
        total = len(book.pages)
        for i, page in enumerate(book.pages, start=1):
            image = stamp(page, i, total)
            name = "%s%02d.webp" % (meta["file_prefix"], i)
            image.save(PAGE_DIR / name, "WEBP", quality=74, method=4)
            names.append(name)
            widths.append(image.width)
            heights.append(image.height)
        docs[doc_id] = {
            "title": meta["title"],
            "topic": meta["topic"],
            "type": "Notes",
            "level": "a-level-9618",
            "levelLabel": "A Level 9618",
            "pages": names,
            "widths": widths,
            "heights": heights,
        }
        print(meta["title"], total, "pages")
    CATALOG.write_text(json.dumps(catalog, indent=1, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
