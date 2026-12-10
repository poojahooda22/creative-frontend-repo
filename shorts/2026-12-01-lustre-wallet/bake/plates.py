"""Paints the two card artworks that are flat shapes with soft gradients, rather than rendering them.

  python bake/plates.py <work folder> bars ring

bars  the white card: a pale block seen from a corner, crossed by a crimson bar and a bar that
      runs from blue to red, with a pearl bead, a small blue block and red hatching;
ring  the blue card: a thick glass ring around a disc that runs from pink to blue, a violet tube
      and a thin rod behind it, a glass marble, on violet with a block of deep blue.

Both are laid out in the card's own units (the reference's card is 186.2 units wide and 120.3
high) and take colours sampled from the reference. The white card's edges were placed from pixel
columns of two still frames. The ring card is only ever seen while the carousel moves, so its
shapes were read off one enlarged frame, good to about two units, and a few of its fills are
filled in between samples. Everything is drawn at twice the saved size and scaled down, which
smooths the edges.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OVERSAMPLE = 2


def rgb(hex_colour):
    return np.array([int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5)], dtype=np.float32)


def smooth(value, low, high):
    """0 below `low`, 1 above `high`, an S-curve between."""
    t = np.clip((value - low) / (high - low), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


class Plate:
    """A canvas measured in units, with soft-edged shapes and colour ramps."""

    def __init__(self, width, height, density, background):
        self.scale = density * OVERSAMPLE
        self.w, self.h = round(width * self.scale), round(height * self.scale)
        self.canvas = np.empty((self.h, self.w, 3), np.float32)
        self.canvas[:] = rgb(background)
        ys, xs = np.mgrid[0 : self.h, 0 : self.w].astype(np.float32)
        self.X = (xs + 0.5) / self.scale
        self.Y = (ys + 0.5) / self.scale

    def ramp(self, position, stops):
        """Colours for a field of positions from [(position, '#hex'), ...]."""
        places = [place for place, _ in stops]
        colours = np.array([rgb(colour) for _, colour in stops])
        out = np.empty(position.shape + (3,), np.float32)
        for channel in range(3):
            out[..., channel] = np.interp(position, places, colours[:, channel])
        return out

    def below(self, slope, at_zero, soft=0.0):
        """Coverage of the side of the line y = at_zero + slope * x that is lower on the picture.
        `soft` widens the edge to that many units."""
        distance = (self.Y - at_zero - slope * self.X) / np.hypot(1.0, slope)
        if soft > 0.0:
            return smooth(distance, -soft / 2, soft / 2)
        return np.clip(distance * self.scale + 0.5, 0.0, 1.0)

    def right_of(self, x):
        return np.clip((self.X - x) * self.scale + 0.5, 0.0, 1.0)

    def area(self, polygon, feather=0.0):
        mask = Image.new("L", (self.w, self.h), 0)
        ImageDraw.Draw(mask).polygon([(x * self.scale, y * self.scale) for x, y in polygon], fill=255)
        if feather > 0.0:
            mask = mask.filter(ImageFilter.GaussianBlur(feather * self.scale))
        return np.asarray(mask, np.float32) / 255

    def blob(self, centre, radius_x, radius_y=None):
        """1 at the centre, falling away like a bell; about nothing left at twice the radius."""
        radius_y = radius_x if radius_y is None else radius_y
        return np.exp(-(((self.X - centre[0]) / radius_x) ** 2 + ((self.Y - centre[1]) / radius_y) ** 2))

    def lines(self, slope, pitch, thickness, through):
        """Parallel lines `pitch` apart (measured upright) and `thickness` thick, one of them
        passing through the point `through`."""
        offset = through[1] - slope * through[0]
        phase = ((self.Y - slope * self.X - offset) / pitch + 0.5) % 1.0
        distance = np.abs(phase - 0.5) * pitch
        edge = self.scale / np.hypot(1.0, slope)
        return np.clip((thickness / 2 - distance) * edge + 0.5, 0.0, 1.0)

    def paint(self, colour, mask, strength=1.0):
        cover = (mask * strength)[..., None]
        self.canvas = self.canvas * (1.0 - cover) + colour * cover

    def disc(self, centre, radius):
        """Coverage of a disc, and where each point of it is on a ball's face (-1 to 1 each way)."""
        dx = (self.X - centre[0]) / radius
        dy = (self.Y - centre[1]) / radius
        inside = np.clip((1.0 - np.hypot(dx, dy)) * radius * self.scale + 0.5, 0.0, 1.0)
        return inside, dx, dy

    def ellipse(self, centre, long_radius, short_radius, turn, grow=0.0):
        """Coverage of an ellipse whose long axis is turned `turn` degrees clockwise from level,
        with every point's place in it: along the long axis and across it, -1 to 1 at the edge.
        `grow` makes it that many units larger all round."""
        angle = np.radians(turn)
        dx, dy = self.X - centre[0], self.Y - centre[1]
        along = (dx * np.cos(angle) + dy * np.sin(angle)) / (long_radius + grow)
        across = (-dx * np.sin(angle) + dy * np.cos(angle)) / (short_radius + grow)
        reach = np.hypot(along, across)
        size = min(long_radius, short_radius) + grow
        return np.clip((1.0 - reach) * size * self.scale + 0.5, 0.0, 1.0), along, across

    def stroke(self, start, end, width):
        """Coverage of a straight line with round ends, and how far along it each point is (0 to 1)."""
        dx, dy = end[0] - start[0], end[1] - start[1]
        along = np.clip(((self.X - start[0]) * dx + (self.Y - start[1]) * dy) / (dx * dx + dy * dy), 0.0, 1.0)
        distance = np.hypot(self.X - start[0] - along * dx, self.Y - start[1] - along * dy)
        return np.clip((width / 2 - distance) * self.scale + 0.5, 0.0, 1.0), along

    def field(self, samples, power=2.0):
        """A smooth field of colour through [(x, y, '#hex'), ...]: every point takes the colours
        of the samples near it, the nearer the more."""
        total = np.zeros(self.X.shape + (3,), np.float32)
        weight_sum = np.zeros(self.X.shape, np.float32)
        for x, y, colour in samples:
            weight = 1.0 / (((self.X - x) ** 2 + (self.Y - y) ** 2) ** (power / 2) + 1e-3)
            total += rgb(colour) * weight[..., None]
            weight_sum += weight
        return total / weight_sum[..., None]

    def save(self, path):
        picture = Image.fromarray((np.clip(self.canvas, 0.0, 1.0) * 255 + 0.5).astype(np.uint8))
        picture = picture.resize((self.w // OVERSAMPLE, self.h // OVERSAMPLE), Image.LANCZOS)
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        picture.save(path)
        return picture.size


def mix(a, b, weight):
    weight = weight[..., None]
    return a * (1.0 - weight) + b * weight


# ---- the white card ----

CARD_W, CARD_H = 186.2, 120.3
WHITE = "#FBF8FC"  # the card's own white where the picture ends, as the page paints it


def plate_bars(path):
    plate = Plate(CARD_W * 0.47, CARD_H, 12, WHITE)
    X, Y = plate.X, plate.Y
    right = 83.2
    # Lines measured on the reference, each as y = at_zero + slope * x.
    bar_low = (0.6025, -0.6025 * 35.1 + 3.2)       # the crimson bar's lower edge
    bar_high = (0.6025, -0.6025 * 35.1 - 3.2)      # and its upper edge
    wedge_high = (0.60, 14.44)                      # the blue-to-red bar's upper edge
    wedge_low = (0.60, 21.8)                        # and its lower edge
    step = (0.60, 37.3)                             # where the band under it turns paler
    band_foot = (0.5625, 49.45)                     # where that band ends and the hatching starts
    foot = (-0.525, 37.45 + 0.525 * right)          # the long line the block stands on
    slab_low = (0.594, 79.52)                       # the white slab's lower left edge

    def line(spec):
        return spec[1] + spec[0] * X

    in_block = 1.0 - plate.right_of(right)

    # ---- the hatching: pale grey-rose on the left, red where it nears the slab ----
    slab = plate.right_of(8.3) * plate.below(*foot) * (1.0 - plate.below(*slab_low))
    hatched = plate.below(*band_foot) * (1.0 - slab) * np.maximum(plate.below(*foot), 1.0 - plate.right_of(27.5))
    warmth = plate.blob((40.0, 108.0), 27.0, 22.0)
    plate.paint(rgb("#F79CAC"), hatched * plate.blob((40.0, 110.0), 30.0, 20.0), 0.95)
    strokes = plate.lines(-0.556, 4.0, 1.25, (5.6, 57.6))
    stroke_colour = mix(mix(plate.ramp(Y, [(50.0, "#C9BEC4"), (80.0, "#B9A6AC"), (97.0, "#AE8C94"), (112.0, "#C4B4B8"), (120.0, "#CFC4C6")]),
                            np.broadcast_to(rgb("#9A5A68"), X.shape + (3,)), smooth(warmth, 0.12, 0.5)),
                        np.broadcast_to(rgb("#8A3545"), X.shape + (3,)), smooth(warmth, 0.45, 0.9))
    plate.paint(stroke_colour, strokes * hatched)

    # ---- the slab: white, bluish towards its lower left edge, which catches a pale blue light ----
    depth = (line(slab_low) - Y) / np.hypot(1.0, slab_low[0])
    near = plate.ramp(depth, [(0.0, "#EEE4FC"), (1.3, "#D2D9F4"), (2.4, "#B4CCE4"), (3.9, "#AFD2E6"), (5.0, "#C4E1F4"),
                              (6.3, "#E0F3FF"), (9.0, "#E8F1FF"), (15.0, "#F6F4FD"), (24.0, WHITE)])
    far = plate.ramp(depth, [(0.0, "#E6D8EA"), (1.7, "#DCD3E7"), (3.0, "#D7D6EC"), (5.0, "#D8DAF4"), (7.0, "#DCE0FC"),
                             (9.5, "#E3E5FC"), (15.0, "#F6F2FC"), (24.0, WHITE)])
    tail = plate.ramp(depth, [(0.0, "#FFF0FA"), (2.0, "#FBF1FC"), (5.5, "#EFEEF8"), (9.0, "#F3F3FF"), (20.0, "#F8F6FC"), (30.0, WHITE)])
    edge_colour = mix(mix(near, far, smooth(X, 14.0, 32.0)), tail, smooth(X, 38.0, 54.0))
    plate.paint(edge_colour, slab * smooth(depth, -0.2, 0.2))
    # The bead's shade lies on the slab under it.
    plate.paint(rgb("#B7AECB"), slab * plate.blob((46.5, 95.6), 12.5, 3.6), 0.9)

    # ---- the band under the lower bar: lilac with a magenta glow, then a paler strip ----
    lower = in_block * plate.below(*wedge_low) * (1.0 - plate.below(*step)) * (1.0 - plate.right_of(37.5))
    lower_colour = plate.ramp(X, [(0.0, "#D6D3FE"), (8.0, "#D4CEFE"), (17.6, "#E6BEF2"), (30.6, "#FBD0F0"), (38.0, "#FDD6F2")])
    lower_colour = mix(lower_colour, np.broadcast_to(rgb("#C6C2F5"), X.shape + (3,)),
                       smooth((Y - line(wedge_low)) / 14.9, 0.35, 1.0) * (1.0 - smooth(X, 6.0, 15.0)) * 0.9)
    plate.paint(lower_colour, lower)
    plate.paint(rgb("#EC9BE8"), lower * plate.blob((17.2, 35.2), 7.5, 5.0), 0.9)
    pale = plate.below(*step) * (1.0 - plate.below(*band_foot)) * (1.0 - plate.right_of(27.6))
    pale_colour = plate.ramp(X, [(0.0, "#E3DBF8"), (13.6, "#E7DAEE"), (21.6, "#DAD9FA"), (27.0, "#C6C5EE")])
    pale_colour = mix(pale_colour, np.broadcast_to(rgb("#E9DDEE"), X.shape + (3,)),
                      smooth((Y - line(step)) / 12.0, 0.4, 1.0) * (1.0 - smooth(X, 10.0, 20.0)) * 0.8)
    plate.paint(pale_colour, pale)

    # ---- the band between the bars and the corner above it ----
    floor = np.minimum(line(wedge_high), line(foot))
    middle = in_block * plate.below(*bar_low) * (1.0 - np.maximum(plate.below(*wedge_high), plate.below(*foot)))
    across = np.clip((Y - line(bar_low)) / np.maximum(floor - line(bar_low), 1.0), 0.0, 1.0)
    middle_colour = plate.ramp(X, [(0.0, "#C5C4E2"), (5.6, "#C6C5E4"), (17.6, "#D0BCD4"), (30.6, "#C8B2DB"), (43.6, "#D0A4C8"),
                                   (55.6, "#DDA9BE"), (67.6, "#EEABBD"), (83.2, "#EDADBE")])
    # Paler towards the lower bar on the left; rosier towards the crimson bar on the right, and
    # in its shade further left; a shade greyer along the line the block stands on.
    middle_colour = mix(middle_colour, np.broadcast_to(rgb("#F8DEF8"), X.shape + (3,)), smooth(across, 0.6, 1.0) * (1.0 - smooth(X, 50.0, 62.0)) * 0.85)
    middle_colour = mix(middle_colour, np.broadcast_to(rgb("#FF86A4"), X.shape + (3,)), (1.0 - across) ** 1.6 * smooth(X, 46.0, 66.0) * 0.9)
    middle_colour = mix(middle_colour, np.broadcast_to(rgb("#B584BC"), X.shape + (3,)),
                        (1.0 - across) ** 2.2 * smooth(X, 22.0, 40.0) * (1.0 - smooth(X, 46.0, 56.0)) * 0.75)
    middle_colour = mix(middle_colour, np.broadcast_to(rgb("#D3BFC8"), X.shape + (3,)), smooth(across, 0.9, 1.0) * smooth(X, 60.0, 66.0) * 0.8)
    middle_colour = mix(middle_colour, np.broadcast_to(rgb("#EEDCE7"), X.shape + (3,)),
                        smooth(across, 0.72, 0.97) * smooth(X, 50.0, 58.0) * (1.0 - smooth(X, 60.0, 66.0)) * 0.8)
    plate.paint(middle_colour, middle)
    # The lower bar's top edge shows as a line of pale blue light where the bar is blue.
    plate.paint(rgb("#C8E0FF"), middle * smooth(Y - line(wedge_high), -2.2, -0.2) * (1.0 - smooth(X, 6.0, 15.0)), 0.9)
    # The small ball above drops a shade on the band.
    plate.paint(rgb("#AE96B2"), middle * plate.blob((20.2, 13.6), 6.6, 1.9), 0.85)

    # ---- above the crimson bar: violet rose turning coral, brightest along the bar ----
    upper = in_block * (1.0 - plate.below(*bar_high))
    upper_colour = plate.ramp(X, [(38.0, "#9480BE"), (44.0, "#A07AB4"), (50.0, "#A878B0"), (56.0, "#BC74A8"), (62.0, "#D07CA4"),
                                  (68.0, "#E284A0"), (74.0, "#EE88A2"), (83.2, "#F58CA5")])
    reach = (line(bar_high) - Y) / np.hypot(1.0, bar_high[0])
    upper_colour = mix(upper_colour, np.broadcast_to(rgb("#FF86A8"), X.shape + (3,)), (1.0 - smooth(reach, 0.0, 6.0)) * smooth(X, 58.0, 70.0) * 0.8)
    upper_colour = mix(upper_colour, np.broadcast_to(rgb("#C8859E"), X.shape + (3,)), smooth(reach, 7.0, 13.0) * smooth(X, 62.0, 70.0) * (1.0 - smooth(X, 72.0, 80.0)) * 0.6)
    upper_colour = mix(upper_colour, np.broadcast_to(rgb("#FCA7BB"), X.shape + (3,)), plate.blob((84.0, 20.5), 9.0, 5.0) * 0.9)
    plate.paint(upper_colour, upper)

    # ---- the crimson bar: indigo where it meets the top edge, crimson for most of its length ----
    crimson = in_block * plate.below(*bar_high) * (1.0 - plate.below(*bar_low))
    plate.paint(plate.ramp(X, [(28.0, "#443A96"), (36.0, "#4A2C80"), (43.6, "#5A2068"), (49.5, "#751650"), (55.6, "#900C38"),
                               (61.5, "#B40A38"), (67.6, "#CE0A38"), (76.0, "#D81A46"), (83.2, "#DC3A5E")]), crimson)

    # ---- the lower bar: blue at the card's edge, through violet to red, ending in a red point ----
    tip = (59.6, 50.2)
    wedge = np.maximum(plate.below(*wedge_high) * (1.0 - plate.below(*wedge_low)) * (1.0 - plate.right_of(37.1)),
                       plate.area([(37.0, 36.6), tip, (57.6, 51.6), (41.6, 52.0), (37.0, 44.5)]))
    wedge_colour = plate.ramp(X, [(0.0, "#2468DC"), (5.6, "#2068DA"), (11.0, "#3450C4"), (17.6, "#5434AC"), (24.0, "#8A3C90"),
                                  (30.6, "#B8406E"), (37.0, "#DE1C56"), (43.6, "#F0084A"), (52.0, "#EE1048"), (59.6, "#E02050")])
    plate.paint(wedge_colour, wedge)
    # Its lower edge is in shade where it is blue.
    plate.paint(rgb("#2A46A8"), wedge * smooth(Y - line(wedge_low), -1.9, -0.3) * (1.0 - smooth(X, 10.0, 22.0)), 0.75)

    # ---- the small block beside the bead: violet next to the red point, blue further down ----
    block = [(25.6, 53.1), (37.0, 47.1), (41.6, 52.3), (34.0, 57.8), (30.6, 66.1), (26.9, 62.8)]
    along = ((X - 38.5) * -10.0 + (Y - 49.5) * 11.5) / (10.0 * 10.0 + 11.5 * 11.5)
    plate.paint(plate.ramp(along, [(0.0, "#9450B0"), (0.45, "#6A4CC0"), (1.0, "#4E48C8")]), plate.area(block, feather=0.1))

    # ---- the bead: mauve and dark at its top, white low down, lilac on its right ----
    inside, dx, dy = plate.disc((48.75, 73.9), 19.6)
    bead = plate.ramp(dy, [(-1.0, "#B98AA0"), (-0.6, "#C795AA"), (-0.25, "#E6BFD2"), (0.0, "#F3D8E6"), (0.3, "#FBF1F8"), (0.45, "#FFFFFF"), (1.0, "#FFFFFF")])
    cap = np.exp(-((dx - 0.04) / 0.62) ** 2 - ((dy + 0.7) / 0.25) ** 2) + 0.45 * np.exp(-((dx - 0.16) / 0.3) ** 2 - ((dy + 0.42) / 0.2) ** 2)
    bead = mix(bead, np.broadcast_to(rgb("#7A465C"), X.shape + (3,)), np.clip(cap * 0.88, 0.0, 1.0))
    bead = mix(bead, np.broadcast_to(rgb("#B28FB6"), X.shape + (3,)), smooth(dx, 0.05, 0.8) * (1.0 - smooth(dy, 0.25, 0.75)) * 0.8)
    facing = np.sqrt(np.clip(1.0 - dx * dx - dy * dy, 0.0, 1.0))
    bead = mix(bead, np.broadcast_to(rgb("#B596AE"), X.shape + (3,)), (1.0 - facing) ** 3.0 * (1.0 - smooth(dy, 0.2, 0.9) * 0.6) * 0.9)
    # A thread of light along the very top of its outline.
    bead = mix(bead, np.broadcast_to(rgb("#D9BECB"), X.shape + (3,)), (1.0 - facing) ** 5.0 * smooth(-dy, 0.5, 0.95) * 0.8)
    bead = mix(bead, np.broadcast_to(rgb("#DCD6FB"), X.shape + (3,)), np.exp(-((dx - 0.54) / 0.13) ** 2 - ((dy + 0.4) / 0.17) ** 2) * 0.9)
    plate.paint(bead, inside)

    # ---- the small rose ball the top edge cuts: light along its lower rim ----
    inside, dx, dy = plate.disc((22.2, 2.1), 9.5)
    ball = plate.ramp(dy, [(-1.0, "#C98AA2"), (0.0, "#D590A8"), (0.45, "#E29FB9"), (0.72, "#F1C3D9"), (0.9, "#FFEAFF"), (1.0, "#FDE6FB")])
    facing = np.sqrt(np.clip(1.0 - dx * dx - dy * dy, 0.0, 1.0))
    ball = mix(ball, np.broadcast_to(rgb("#FFF4FD"), X.shape + (3,)), np.clip((1.0 - facing) ** 1.5 * smooth(dy, -0.3, 0.5) * 1.15, 0.0, 1.0))
    plate.paint(ball, inside)
    return plate.save(path)


# ---- the blue card ----

ART_H = 75.6  # the picture covers the card's full width and its top 63%


def flat(plate, colour):
    return np.broadcast_to(rgb(colour), plate.X.shape + (3,))


def plate_ring(path):
    plate = Plate(CARD_W, ART_H, 12, "#FAF3FC")
    X, Y = plate.X, plate.Y

    # ---- the ground: white on the left and low in the middle; along the top a band that runs
    # from violet through magenta; violet in the bottom right corner ----
    top = plate.ramp(X, [(40.0, "#E6BCEE"), (60.0, "#B58AF0"), (84.0, "#9E75FD"), (93.0, "#C695FD"), (103.0, "#C870D8"), (116.0, "#DA6CE2"),
                         (129.0, "#C47AEE"), (141.0, "#7C58B8"), (160.0, "#8C68C4")])
    plate.paint(top, smooth(X, 50.0, 60.0) * (1.0 - smooth(Y, 26.0, 44.0)))
    plate.paint(rgb("#EEC6DE"), plate.blob((11.0, 2.0), 13.0, 6.0), 0.9)

    # ---- the rose ball in the top right corner ----
    inside, dx, dy = plate.disc((172.7, 15.1), 9.2)
    facing = np.sqrt(np.clip(1.0 - dx * dx - dy * dy, 0.0, 1.0))
    ball = mix(plate.ramp(dy, [(-1.0, "#C060AE"), (-0.2, "#DC6AB4"), (0.5, "#D478BC"), (1.0, "#C99AD1")]), flat(plate, "#E7B4DE"), (1.0 - facing) ** 2.0 * 0.8)
    ball = mix(ball, flat(plate, "#F2A8D8"), np.exp(-((dx + 0.3) / 0.3) ** 2 - ((dy + 0.35) / 0.3) ** 2) * 0.6)
    plate.paint(ball, inside * smooth(1.0 - np.hypot(dx, dy), 0.0, 0.12), 0.9)

    # ---- the violet tube: a band of light near its upper side, darkest three quarters down ----
    high = (0.458, 3.0 - 0.458 * 82.1)
    low = (0.477, 35.3 - 0.477 * 80.9)
    tube = plate.below(*high) * (1.0 - plate.below(*low)) * smooth(X, 48.0, 62.0)
    across = np.clip((Y - (high[1] + high[0] * X)) / ((low[1] + low[0] * X) - (high[1] + high[0] * X)), 0.0, 1.0)
    tube_colour = plate.ramp(across, [(0.0, "#7E66FC"), (0.07, "#9A86FD"), (0.15, "#C0B2FF"), (0.27, "#9690F8"), (0.45, "#6A74F7"), (0.6, "#6470F2"),
                                      (0.72, "#4A52DC"), (0.8, "#2A4CC6"), (0.9, "#3A40C8"), (1.0, "#3440C0")])
    # The shade under it is deepest on the left; the right end turns violet.
    tube_colour = mix(tube_colour, flat(plate, "#5A5CE6"), smooth(across, 0.62, 0.8) * smooth(X, 114.0, 132.0) * 0.75)
    tube_colour = mix(tube_colour, flat(plate, "#8C74FA"), (1.0 - smooth(across, 0.2, 0.55)) * smooth(X, 126.0, 144.0) * 0.5)
    # Beyond the marble it is in the shade of the pane: an even violet blue, darker towards the corner.
    beyond = plate.ramp(Y + (X - 165.0) * 0.25, [(40.0, "#A9A0F6"), (52.0, "#8C8CF6"), (60.0, "#6E74F2"), (68.0, "#5860E8"), (78.0, "#4850DD")])
    tube_colour = mix(tube_colour, beyond, smooth(X, 143.0, 152.0))
    tube_colour = mix(tube_colour, flat(plate, "#6C76F6"), (1.0 - smooth(across, 0.1, 0.4)) * (1.0 - smooth(X, 80.0, 96.0)) * 0.7)
    plate.paint(tube_colour, tube)

    # ---- the frosted pane on the right, and the dark blue bar that is its edge ----
    pane = plate.area([(132.7, 29.1), (165.7, 2.1), (168.0, -2.0), (190.0, -2.0), (190.0, 58.0), (150.0, 50.0)], feather=0.5)
    pane_colour = plate.ramp((X - 133.0) * 0.6 + (Y - 2.0) * 0.8, [(0.0, "#C4C6E8"), (14.0, "#B0B2DC"), (26.0, "#BEA6D8"), (40.0, "#CDB8E8"), (56.0, "#AE9CF8"), (70.0, "#A294F6")])
    plate.paint(pane_colour, pane * (1.0 - smooth(Y, 40.0, 58.0)), 0.95)
    for width, colour in ((6.4, "#9AA2F2"), (4.4, "#2242B4")):
        bar, _ = plate.stroke((133.2, 28.7), (168.0, 0.2), width)
        plate.paint(rgb(colour), bar)

    # ---- the thin rod under the tube: lilac, then rose, then orange ----
    rod, along = plate.stroke((78.0, 33.9), (163.0, 74.4), 3.0)
    plate.paint(plate.ramp(along, [(0.0, "#DCCBF0"), (0.2, "#E6CDEA"), (0.36, "#DCC4EA"), (0.5, "#F0B6DC"), (0.6, "#F4AE98"),
                                   (0.68, "#F2A844"), (0.77, "#F0A860"), (0.87, "#D29CC8"), (1.0, "#B8A0DC")]), rod)

    # ---- the block of deep blue in the bottom left, which the ring stands in front of ----
    block = plate.area([(-2.0, 43.9), (13.9, 36.3), (62.0, 36.3), (76.0, 60.0), (76.0, 80.0), (-2.0, 80.0)], feather=0.15)
    plate.paint(plate.ramp(X + (Y - 60.0) * 0.4, [(0.0, "#0119BD"), (20.0, "#0420C6"), (45.0, "#1A34DA"), (70.0, "#1838D2")]), block)

    # ---- the second ring, low in the middle: blue within, a lilac disc at its foot ----
    second, s_along, s_across = plate.ellipse((90.0, 63.5), 21.5, 17.5, 18.0)
    inner, _, _ = plate.ellipse((90.0, 63.5), 21.5, 17.5, 18.0, grow=-1.7)
    plate.paint(plate.ramp(Y, [(44.0, "#B4C0F2"), (56.0, "#C6C4F8"), (70.0, "#D0C8FA")]), second)
    inside_colour = plate.ramp(s_along, [(-1.0, "#3C5CE6"), (-0.45, "#2548E5"), (0.05, "#1651E5"), (0.45, "#1174F8"), (0.8, "#5892EC"), (1.0, "#7F9AF2")])
    inside_colour = mix(inside_colour, flat(plate, "#8FA6F2"), (1.0 - smooth(s_across, -0.95, -0.55)) * 0.7)
    plate.paint(inside_colour, inner)
    foot_disc, f_along, f_across = plate.ellipse((89.0, 68.6), 13.4, 8.2, 14.0)
    plate.paint(plate.ramp(f_along, [(-1.0, "#C4BAFC"), (-0.3, "#AAA4FC"), (0.3, "#7480FC"), (1.0, "#6480FC")]), foot_disc)
    foot_in, _, _ = plate.ellipse((89.0, 68.6), 13.4, 8.2, 14.0, grow=-1.1)
    plate.paint(rgb("#E6DEFC"), foot_disc * (1.0 - foot_in) * (1.0 - smooth(f_across, -0.2, 0.6)), 0.9)

    # ---- the large ring: one band of glass around the disc; its colour runs round it ----
    disc_at, disc_long, disc_short, disc_turn = (49.0, 30.5), 28.7, 20.6, 54.0
    outline, o_along, o_across = plate.ellipse((47.2, 32.1), 34.9, 26.3, 25.0)
    skirt = plate.area([(14.0, 36.0), (19.5, 46.5), (27.4, 59.6), (39.5, 66.6), (50.7, 71.6), (69.5, 77.0), (74.5, 62.0), (80.0, 40.0), (50.0, 30.0)], feather=0.25)
    plate.paint(plate.ramp(X, [(18.0, "#8A96F4"), (30.0, "#6E84EC"), (38.0, "#4A62DA"), (46.0, "#5A58C0"), (53.0, "#6455AD"), (60.0, "#2C40C8"), (68.0, "#1038CD")]), skirt)
    angle = np.degrees(np.arctan2(Y - disc_at[1], X - disc_at[0]))
    band_colour = plate.ramp(angle, [
        (-180.0, "#8E71FE"), (-168.0, "#5462E4"), (-155.0, "#5567E7"), (-147.0, "#A690EC"), (-137.0, "#E0ACF6"), (-110.0, "#E2B8F4"),
        (-90.0, "#D8B0F0"), (-60.0, "#CCA4F2"), (-49.0, "#CAA0F2"), (-23.0, "#DFD0FD"), (5.0, "#CDB2F5"), (17.0, "#C3B7F7"), (33.0, "#B4A9F5"),
        (45.0, "#6C78E8"), (50.0, "#4C68E3"), (65.0, "#646CE0"), (81.0, "#795FD6"), (95.0, "#3C4CC0"), (107.0, "#1C40A8"), (120.0, "#2E60D0"),
        (131.0, "#5A84E6"), (144.0, "#9DA7F9"), (149.0, "#9E9CF8"), (156.0, "#AA92FE"), (168.0, "#9A7CF6"), (180.0, "#8E71FE")])
    _, d_along, d_across = plate.ellipse(disc_at, disc_long, disc_short, disc_turn)
    from_disc = np.clip(np.hypot(d_along, d_across) - 1.0, 0.0, None)
    to_edge = np.clip(1.0 - np.hypot(o_along, o_across), 0.0, None)
    outward = from_disc / np.maximum(from_disc + to_edge, 1e-4)
    # Low on the left the band is periwinkle towards its outer edge and azure next to the disc.
    low_left = smooth(angle, 112.0, 126.0) * (1.0 - smooth(angle, 146.0, 156.0))
    band_colour = mix(band_colour, flat(plate, "#96AAF0"), low_left * smooth(outward, 0.45, 0.8) * 0.9)
    band_colour = mix(band_colour, flat(plate, "#3677E0"), low_left * (1.0 - smooth(outward, 0.15, 0.5)) * 0.85)
    plate.paint(band_colour, outline)

    # ---- the line of light along the ring's foot, from its left side round to the bottom edge ----
    trace = Image.new("L", (plate.w, plate.h), 0)
    points = [(16.6, 38.5), (20.4, 45.6), (24.4, 52.8), (29.0, 58.6), (35.0, 62.6), (42.0, 65.8), (50.7, 69.6), (60.0, 72.6), (70.0, 76.0)]
    ImageDraw.Draw(trace).line([(x * plate.scale, y * plate.scale) for x, y in points], fill=255, width=round(2.8 * plate.scale), joint="curve")
    trace = np.asarray(trace.filter(ImageFilter.GaussianBlur(0.35 * plate.scale)), np.float32) / 255
    plate.paint(plate.ramp(X, [(16.0, "#A49CF8"), (24.0, "#B2ACF4"), (32.0, "#C8BEF4"), (41.0, "#E0C2F4"), (47.0, "#EED0FE"), (58.0, "#DCC0F6"), (70.0, "#C4B2F0")]), trace)

    # ---- the lip of the ring: a light band outside the disc's left edge ----
    disc, _, _ = plate.ellipse(disc_at, disc_long, disc_short, disc_turn)
    lip, _, _ = plate.ellipse((disc_at[0] - 1.5, disc_at[1] - 0.6), disc_long, disc_short, disc_turn, grow=0.5)
    plate.paint(plate.ramp(Y, [(4.0, "#F0C4EE"), (20.0, "#F0D2FA"), (34.0, "#EAD2F8"), (46.0, "#DCC8F8"), (58.0, "#B8AEF8")]), lip * (1.0 - disc))

    # ---- the disc: its colour runs from hot pink on the left through violet to blue ----
    sweep = X + (Y - 30.0) * 0.12
    disc_colour = plate.ramp(sweep, [(26.0, "#E88ABA"), (33.0, "#EC78B8"), (40.0, "#F060B2"), (45.5, "#FA66C8"), (50.0, "#D060DC"), (54.0, "#AC60E4"),
                                     (58.5, "#8660E8"), (62.5, "#4450E0"), (67.0, "#2440D7"), (74.0, "#1E36CC")])
    # Coral along its top; lighter rose low on the left; lilac along its right edge.
    disc_colour = mix(disc_colour, flat(plate, "#F887A8"), (1.0 - smooth(Y, 5.0, 17.0)) * (1.0 - smooth(X, 46.0, 58.0)) * 0.85)
    disc_colour = mix(disc_colour, flat(plate, "#C87CDC"), (1.0 - smooth(Y, 5.0, 14.0)) * smooth(X, 46.0, 58.0) * 0.7)
    disc_colour = mix(disc_colour, flat(plate, "#A898EC"), smooth(np.hypot(d_along, d_across), 0.8, 1.0) * (1.0 - smooth(angle, -5.0, 25.0)) * smooth(angle, -75.0, -40.0) * 0.8)
    disc_colour = mix(disc_colour, flat(plate, "#A870EE"), smooth(Y, 44.0, 56.0) * smooth(X, 50.0, 58.0) * (1.0 - smooth(X, 60.0, 66.0)) * 0.7)
    plate.paint(disc_colour, disc)
    # A glint of yellow and orange low on the disc's left edge, where the lip meets the light.
    glint = np.exp(-(((X - 39.6) * 0.82 - (Y - 46.4) * 0.57) / 1.5) ** 2 - (((X - 39.6) * 0.57 + (Y - 46.4) * 0.82) / 5.0) ** 2)
    plate.paint(rgb("#FF9C50"), np.maximum(disc, lip) * np.clip(glint * 1.25, 0.0, 1.0))
    core = np.exp(-(((X - 39.4) * 0.82 - (Y - 46.2) * 0.57) / 0.8) ** 2 - (((X - 39.4) * 0.57 + (Y - 46.2) * 0.82) / 2.8) ** 2)
    plate.paint(rgb("#FFE680"), np.maximum(disc, lip) * core, 0.95)

    # ---- the marble: clear, with blue through its middle and a spot of orange on the left ----
    inside, dx, dy = plate.disc((156.7, 45.1), 12.6)
    facing = np.sqrt(np.clip(1.0 - dx * dx - dy * dy, 0.0, 1.0))
    marble = plate.ramp(dy, [(-1.0, "#E4DEF8"), (0.0, "#EEE6FE"), (1.0, "#C8CCF4")])
    marble = mix(marble, flat(plate, "#0872CC"), np.clip(np.exp(-((dx - 0.12) / 0.36) ** 2 - ((dy + 0.05) / 0.74) ** 2) * 1.2, 0.0, 1.0))
    marble = mix(marble, flat(plate, "#3C86D4"), np.exp(-((dx - 0.2) / 0.3) ** 2 - ((dy + 0.62) / 0.3) ** 2) * 0.85)
    marble = mix(marble, flat(plate, "#F2A640"), np.exp(-((dx + 0.5) / 0.2) ** 2 - ((dy - 0.2) / 0.3) ** 2) * 0.95)
    marble = mix(marble, flat(plate, "#90A8E6"), np.exp(-((dx - 0.45) / 0.3) ** 2 - ((dy - 0.6) / 0.25) ** 2) * 0.8)
    marble = mix(marble, flat(plate, "#FFFFFF"), np.clip((1.0 - facing) ** 2.2 * 1.05, 0.0, 1.0))
    plate.paint(marble, inside)

    # ---- the small lilac ball low down, by the rod ----
    inside, dx, dy = plate.disc((115.7, 66.2), 7.0)
    facing = np.sqrt(np.clip(1.0 - dx * dx - dy * dy, 0.0, 1.0))
    small = mix(plate.ramp(dy, [(-1.0, "#D9A7F4"), (0.3, "#DE9FF4"), (1.0, "#C890EC")]), flat(plate, "#F4D6FC"), (1.0 - facing) ** 2.0 * 0.75)
    small = mix(small, flat(plate, "#FBE8FF"), np.exp(-((dx + 0.3) / 0.28) ** 2 - ((dy + 0.35) / 0.28) ** 2) * 0.7)
    plate.paint(small, inside)
    return plate.save(path)


PLATES = {"bars": plate_bars, "ring": plate_ring}


def main():
    work, names = Path(sys.argv[1]), sys.argv[2:]
    for name in names:
        size = PLATES[name](work / "art" / f"art-{name}-final.png")
        print(f"art-{name}-final.png {size[0]}x{size[1]}")


main()
