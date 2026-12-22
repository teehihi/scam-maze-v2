"""Original facial sculpt and hair for the Room 607 adult rehearsal actor.

All distances below are in millimetres in the original rest space. The two
wardrobes and skeleton use the unmodified fit, independent of this sculpt.
"""
import numpy as np


def ramp(x, start, end):
    s = np.clip((x - start) / (end - start), 0., 1.)
    return s*s*(3.-2.*s)


def sculpt(actor, source, target):
    """Fit brows and lashes to the face without moving the eye or joint centres."""
    neutral = actor.raw
    delta = np.zeros_like(neutral)
    shapes = {
        "nose/nose-greek-incr": .35, "nose/nose-hump-incr": .075,
        "nose/nose-scale-depth-incr": .04, "nose/nose-width2-decr": .16,
        "nose/nose-point-up": .18, "nose/nose-scale-vert-decr": .21,
        "chin/chin-bones-incr": .28, "chin/chin-width-incr": .14,
        "chin/chin-prominent-incr": .16,
        "mouth/mouth-angles-up": .32, "mouth/mouth-cupidsbow-incr": .28,
        "mouth/mouth-upperlip-volume-incr": .12, "mouth/mouth-lowerlip-volume-incr": .06,
        "mouth/mouth-upperlip-ext-up": .08, "mouth/mouth-dimples-in": .17,
        "mouth/mouth-scale-horiz-incr": .26, "mouth/mouth-scale-vert-decr": .24,
    }
    for side, bias in (("l", 1.), ("r", .88)):
        shapes.update({
            f"cheek/{side}-cheek-bones-incr": .29*bias,
            f"cheek/{side}-cheek-inner-incr": .28*bias,
            f"cheek/{side}-cheek-volume-decr": .045,
            f"eyes/{side}-eye-eyefold-convex": .34*bias,
            f"eyes/{side}-eye-eyefold-down": .06*bias,
            f"eyes/{side}-eye-bag-incr": .054*bias,
        })
    for key, strength in shapes.items():
        delta += target(source, key, len(neutral)) * strength

    # A slightly taller opening through the centre. Cancel this offset on
    # closure so the two margins still meet throughout the sleeping pose.
    aperture = np.zeros_like(delta)
    for side, strength in (("l", 1.), ("r", .935)):
        for i, amount in enumerate((.064, .132, .105), 1):
            aperture += target(source, f"eyes/{side}-eye-height{i}-incr", len(neutral))*strength*amount

    x, y, z = (actor.verts*1000.).T
    ax = np.abs(x)

    def patch(cx, cy, w, h):
        return np.exp(-.5*(((ax-cx)/w)**2 + ((y-cy)/h)**2))

    # A mild smile on one side, a fuller lip junction and a softer lower lid.
    mm = delta * (1000.*actor.scale)
    mm[:, 0] += np.sign(x) * (1.17*patch(53, 1547, 15, 17) - .92*patch(43, 1525, 16, 11)
                               + .96*patch(45, 1588, 12, 14) - .63*patch(14, 1575, 6, 6))
    mm[:, 1] += ((.42*np.tanh(x/17.) + .51)*patch(23, 1547, 8, 7)
                  + .29*patch(32, 1613.5, 10, 3.7) + .46*patch(43, 1620, 5.6, 5))
    mm[:, 2] += (1.03*patch(44, 1592, 16, 11) - .37*patch(25, 1547, 6.7, 5)
                  + .54*patch(31, 1613, 11, 3.8) + .46*patch(30, 1623, 12, 3.1)
                  + .8*patch(29, 1604, 14, 6) + .7*patch(0, 1596, 6, 13)
                  + .61*patch(11, 1550, 6, 2.8) + .52*patch(0, 1521, 18, 9))
    mask = (ramp(y, 1497, 1516) * ramp(z, 36, 92) * ramp(y, 1660, 1640))[:, None]
    mm = (mm + 1000.*actor.scale*aperture)*mask
    actor.blink -= actor.scale*aperture*mask
    # Hold helper vertices outside the head and all animation bind transforms fixed.
    # Compress the lower third around the eyes. Preserve the ear roots and the
    # neck seam. Move both lip margins together, then bring the resting lips
    # gently into contact using the same expression field as the open shape.
    lower = ramp(y, 1610., 1507.) * ramp(y, 1470., 1501.) * ramp(z, 44., 118.)
    cheek = ramp(z, 48., 110.) * ramp(y, 1494., 1522.) * ramp(y, 1666., 1628.)
    mm[:, 1] += 9.2*lower + 2.3*patch(9, 1548, 27, 18)*cheek
    mm[:, 0] += np.tanh(x/31.)*cheek*(2.32*patch(56, 1593, 20, 40)
                                     + 2.0*patch(46, 1536, 16, 17))
    mm[:, 2] += cheek*(1.04*patch(0, 1608, 7, 11) + .62*patch(45, 1583, 15, 14)
                       - .89*patch(0, 1579, 11, 8) - .76*patch(11, 1553, 11, 7))
    mm -= actor.mouth*1000. * (.072*patch(0, 1547, 18, 6)*ramp(z, 127., 150.))[:, None]
    actor.verts += mm / 1000.
    actor.raw = neutral + mm / (1000.*actor.scale)
    try:
        brows, _ = actor.fit("eyebrows/eyebrow008/eyebrow008", "Brows", facial=True)
        lashes, _ = actor.fit("eyelashes/eyelashes01/eyelashes01", "Lashes", facial=True)
    finally:
        actor.raw = neutral

    # Relax the inner ends and flatten the arch while retaining the temple taper.
    x = brows.xyz[:, 0]*1000.
    a = np.abs(x)
    height = (3.24*np.exp(-((a-10)/18)**2) - .39*np.exp(-((a-41)/14)**2)
              + .58*np.sign(x) + .18*np.sin(x*.38))
    # Fuller inner brow and a softer arch, with the tail lifted off the lid.
    brows.xyz[:, 1] += (brows.xyz[:, 1] - np.mean(brows.xyz[:, 1]))*.17
    brows.xyz[:, 1] += (height + .58*ramp(a, 19., 44.) + .27)*.001
    brows.xyz[:, 2] += (.72 + .14*height)*.001
    # Keep the roots on their original eyelid vertices and soften long free ends.
    from scipy.spatial import cKDTree
    indices = np.unique([i for face in actor.body.faces for i, _ in face])
    lid = actor.verts[indices]
    distance, near = cKDTree(lid).query(lashes.xyz)
    extent = .23*ramp(distance, .0003, .0032)
    lashes.xyz += extent[:, None]*(lid[near]-lashes.xyz)


def hair_atlas(crop):
    """Keep the CC0 crop on the left. The right half has eight original fibre strips."""
    base = crop.copy()
    # Dark neutral roots still catch the warm window light in the room.
    base[:, :, :3] = np.clip(crop[:, :, :3]*1.03 + [5., 4., 3.], 0, 255)
    return strand_atlas(base)


def strand_atlas(base):
    """Eight lanes of strand groups. Their open edges stay irregular after mipmapping."""
    rng = np.random.default_rng(607)
    height, width, _ = base.shape
    locks = np.zeros_like(base)
    pitch = width // 8
    v, u = (np.indices((height, pitch)) + .5) / np.array([height, pitch])[:, None, None]
    for lane in range(8):
        phase = rng.uniform(-np.pi, np.pi)
        # Slightly wandering fibres and narrow groups that separate towards the ends.
        x = (u + .013*np.sin(8*v+phase+u*4) + .006*np.sin(19*v+phase+u)
             + .014*np.sin(3*v+u*31+phase))

        def noise(count):
            return np.interp(x, np.linspace(0., 1., count), rng.uniform(-1., 1., count))

        group, fibre = noise(14), noise(63)
        light = .5 + .5*np.cos(35*x+3*v+phase)
        glint = np.exp(-((v-.42-.13*np.sin(phase+x*3)-.045*group)/.105)**2)
        shade = (22. + 29.*fibre + 17.*group + 8.*light + 6.*np.sin(np.pi*v)
                 + (22. + 21.*fibre)*glint + rng.uniform(-3., 4.))
        edge = np.abs(x-.5)*2
        open_end = ramp(v, .29, .95)
        # Main locks, separated smaller wisps, then staggered baby hairs and single filaments.
        density = (.69 if lane < 3 else .51) - open_end*.27
        alpha = ramp(density + .48*fibre + .51*group - .63*edge**3, .05, .29)
        alpha *= ramp(v, .011, .027+.055*(1.+fibre)+.08*edge)
        alpha *= 1.-ramp(v, .88+.062*group+.043*fibre, .976+.018*fibre)
        if lane == 6:
            # Cut the first few millimetres into fine, staggered root groups.
            alpha = ramp(.54*fibre+.36*group+.35-.5*edge, .03, .26)
            alpha *= ramp(v, .016, .28+.115*group+.09*fibre) * (1.-ramp(v, .72, .96))
            shade = shade*.61 + 87.*(1.-ramp(v, .025, .51))
            alpha *= .85 + .15*ramp(v, .08, .3)
        if lane == 7:
            alpha = 1.-ramp(edge, .79, .98)
            shade = shade*.78 + rng.uniform(15., 25.)
        strip = locks[:, lane*pitch:(lane+1)*pitch]
        strip[:, :, :3] = np.clip(shade[:, :, None]*[1., .975, .963], 7, 111)
        if lane == 6:
            strip[:, :, :3] = np.clip(shade[:, :, None]*[1., .79, .67], 9, 125)
        strip[:, :, 3] = np.rint(255.*alpha*(1.-ramp(np.abs(u-.5), .46, .496)))
    # The last few pixels of the single-filament lane serve as a dark root swatch.
    locks[-(height//28):, -pitch:] = [24, 23, 23, 255]
    return np.concatenate((base, locks), axis=1)


def groom(hair):
    """Fit a close undercut below an asymmetric, lifted part. Coordinates in mm."""
    x, y, z = (hair.xyz*1000.).T
    top = ramp(y, 1662., 1748.)
    front = ramp(z, 83., 140.) * ramp(y, 1634., 1680.)
    # Sink the old squared-off ends into the crown. Leave the roots and nape in place.
    hair.xyz[:, 0] *= 1. - .031*ramp(y, 1595., 1650.) + .024*top
    hair.xyz[:, 1] += (.001*(-5.2*top + front*(-3.4 + 2.2*np.sin(x*.23) + 1.3*np.sin(x*.65))))
    hair.xyz[:, 2] += .001*(front*(5.8+1.4*np.sin(x*.19)) - 2.*top)
    hair.uv[:, 0] = np.clip(hair.uv[:, 0], .002, .998)*.5
    add_swept_hair(hair)


def add_swept_hair(hair):
    """Shape the short crop and its swept locks in millimetres. All share the head joint."""
    from scipy.interpolate import CubicSpline
    rng = np.random.default_rng(607)
    x, y, z = (hair.xyz*1000.).T
    # The fitted sides previously passed inside the temples above the ears.
    temple = ramp(np.abs(x), 49., 68.)*ramp(z, 0., 42.)*ramp(z, 125., 98.)
    hair.xyz[:, 0] += .001*np.sign(x)*temple*(3.1 - 1.6*ramp(y, 1640., 1672.))
    # Hide the exposed blunt tips of the old crop at the part. Lift the
    # short sideburns clear of the ear and feather their lower silhouette.
    part = ramp(y, 1681., 1699.)*ramp(z, 123., 144.)*ramp(np.abs(x-14.), 31., 6.)
    hair.xyz[:, 2] -= .011*part
    tips = ramp(np.abs(x), 50., 67.)*ramp(z, 52., 69.)*ramp(y, 1630., 1598.)
    hair.xyz[:, 1] += .001*tips*(6. + 1.8*np.sin(z*1.2))
    # Recess two blunt ends of the old short crop under the new growth.
    wedge = ramp(z, 94., 124.)*ramp(y, 1665., 1674.)*ramp(y, 1694., 1682.)
    hair.xyz[:, 2] -= .0044*wedge*ramp(np.abs(x+29.), 17., 7.)
    points, uvs = [], []
    first = len(hair.xyz)
    uv_offset = len(hair.uv) - first  # The source OBJ splits its UV seams.


    # A thin, dark lining closes the small spaces between the crop and the
    # raised crown. The cross sections follow this head, tapering over each ear.
    sections = np.array([
        # y, half-width, front, back
        (1631., 75.7, 155., -51.), (1647., 75.1, 155., -53.),
        (1661., 74.1, 154., -52.), (1675., 72.1, 150., -47.),
        (1690., 68.4, 144., -38.), (1705., 60.8, 136., -27.),
        (1718., 49., 120., -10.), (1726., 35., 104., 7.),
        (1733., 11., 74., 33.), (1734., .35, 54., 53.),
    ])
    sides = 52
    for row, t in enumerate(np.linspace(0., 1., 14)):
        for k in range(sides):
            angle = 2.*np.pi*k/sides
            sn, cs = np.sin(angle), np.cos(angle)
            edge = 1631. + (56.*(1.-sn**6) if cs > 0 else 0.)
            if cs > 0:
                edge += (2.15+1.12*np.sin(17.*sn)+.95*np.sin(31.*sn+.34))*cs
            h = edge + t*(1734.-edge)
            a, f, b = (np.interp(h, sections[:, 0], col) for col in sections.T[1:])
            points.append([a*sn, h, .5*(f+b+(f-b)*cs*(1.+.09*sn*sn))])
            uvs.append([.966+.009*sn, .985+.006*cs])
            if row:
                i, j = first+(row-1)*sides+k, first+(row-1)*sides+(k+1)%sides
                hair.faces.append(tuple((n, n+uv_offset) for n in (i, j, j+sides, i+sides)))

    def lock(guide, radius, lane, *, steps=15, tension=.23):
        # Transport the lateral axis along a cubic centreline. Mild curvature lets
        # light read individual locks without turning every strip into a tube.
        columns = 2 if lane == 7 or radius < 1.2 else 3
        if columns == 2 and steps > 11:
            steps = 11
        t = np.linspace(0., 1., steps+1)
        path = CubicSpline(np.linspace(0., 1., len(guide)), guide, bc_type="natural")
        centres, tangents = path(t), path(t, 1)
        tangents /= np.linalg.norm(tangents, axis=1, keepdims=True)
        normal = (centres-[0., 1647., 44.])/[80.**2, 105.**2, 109.**2]
        axes = np.cross(normal, tangents)
        axes /= np.linalg.norm(axes, axis=1, keepdims=True)
        for k in range(1, len(axes)):
            side = axes[k-1]-tangents[k]*(tangents[k]@axes[k-1])
            if side@axes[k] < 0.:
                axes[k] *= -1.
            axes[k] += side*.68
            axes[k] /= np.linalg.norm(axes[k])
        ridges = np.cross(tangents, axes)
        start = .15 if lane == 6 else .25
        widths = radius*(start+(1.-start)*ramp(t, 0., .31))*(1.-.976*ramp(t, .42, 1.))
        offset = first+len(points)
        for i, v in enumerate(t):
            for j, u in enumerate(np.linspace(-1., 1., columns)):
                points.append(centres[i]+widths[i]*(u*axes[i]-tension*u*u*ridges[i]))
                uvs.append([.5+(lane+.5+.475*u)/16., .004+.99*v])
                if i and j:
                    k = offset+(i-1)*columns+j-1
                    hair.faces.append(tuple((n, n+uv_offset) for n in (k, k+columns, k+columns+1, k+1)))

    def cluster(guide, radius, count=3):
        # Distinct, nested paths share a root. The space between their tips
        # grows across the curl instead of ending in one cut edge.
        g = np.array(guide, float)
        t = np.linspace(0., 1., len(g))[:, None]
        up = (g - [0., 1647., 44.])/[80.**2, 105.**2, 109.**2]
        up /= np.linalg.norm(up, axis=1, keepdims=True)
        across = np.cross(up, np.gradient(g, axis=0))
        across /= np.linalg.norm(across, axis=1, keepdims=True)
        lock(g, radius*.62, int(rng.integers(0, 3)), steps=18)
        for k in range(count):
            sign = (-1.)**k
            w = rng.uniform(.21, .40) if k < 2 else rng.uniform(.07, .19)
            r = rng.uniform(.39, .86)*sign*radius
            arc = np.sin(t*rng.uniform(2.48, 3.6))
            p = (g + r*across*(.15 + .63*t + .47*arc)
                 + up*arc*rng.uniform(1.2, 4.2) + rng.normal(0., .9, g.shape)*t)
            lock(p, radius*w, int(rng.integers(3, 6)))
            if k == 0 or (count >= 4 and k == 3):
                strand = p + up*arc*rng.uniform(.7, 2.1) + rng.normal(0., 1., g.shape)*t
                lock(strand, rng.uniform(.13, .28), 7, steps=11)

    # The main bank lifts just right of centre before sweeping to the left.
    banks = [
        ((14,1684,140), (9,1710,152), (-10,1731,143), (-40,1728,133), (-69,1705,110), (-81,1678,90)),
        ((11,1683,141), (2,1706,155), (-24,1720,158), (-51,1711,139), (-71,1689,120), (-78,1664,88)),
        ((3,1680,142), (-11,1702,157), (-36,1706,154), (-58,1692,137), (-78,1673,111), (-75,1648,87)),
        ((-7,1680,142), (-25,1697,155), (-45,1694,151), (-63,1682,133), (-77,1656,108)),
        ((-20,1678,140), (-39,1687,147), (-62,1675,134), (-72,1657,114), (-71,1633,88)),
        ((17,1691,136), (11,1726,138), (-9,1745,124), (-39,1740,106), (-68,1720,85), (-83,1701,66)),
        ((17,1694,128), (9,1729,132), (-15,1748,109), (-42,1742,81), (-74,1716,48)),
        ((5,1681,142), (-4,1706,155), (-25,1725,156), (-47,1718,147), (-65,1708,126)),
        ((18,1684,137), (25,1707,147), (47,1714,137), (65,1699,119), (80,1674,89), (75,1652,71)),
        ((23,1685,134), (35,1701,148), (51,1694,140), (70,1672,120), (72,1642,97)),
        ((29,1680,133), (42,1690,142), (57,1684,131), (69,1661,116), (74,1646,94)),
        ((19,1697,126), (32,1721,138), (51,1729,121), (74,1712,92), (81,1691,58)),
        ((20,1693,122), (26,1728,125), (43,1739,103), (67,1722,65), (76,1704,34)),
        ((15,1688,139), (18,1716,142), (26,1730,132), (52,1731,108), (72,1714,83)),
    ]
    for k, guide in enumerate(banks):
        path = np.array(guide, float)
        # Start below the skin line. Keep the point of greatest lift behind
        # the forehead so the fringe is free to fall back in front of it.
        path[0, 2] -= 5.
        if k in (5, 6):
            path[2:4, 1] -= 4.
            path[2:4, 2] -= 3.
        path[0, 1] -= 2.
        path[-1, 0] *= .976
        cluster(path, rng.uniform(6., 9.6), 5 if k < 5 else 4)

    # Break up the silhouette over the crown and comb the shorter layers back.
    for sign in (-1., 1.):
        for k in range(6):
            d = k*13
            y0 = 1741. - .006*(d-27.)**2
            cluster([(sign*10., y0-22, 111-d), (sign*25., y0+3., 105-d),
                     (sign*51., y0-3., 92-d), (sign*rng.uniform(73., 80.), 1701.-k*3, 72-d),
                     (sign*69., 1671.-k*3, 54-d)], rng.uniform(7., 10.), 2)
        for k in range(9):
            h = 1698.-k*6.2
            z0 = 130.-k*3.
            cluster([(sign*47., h-9., z0-12.), (sign*65., h+6., z0-11.),
                     (sign*(79.-k*.4), h-2., z0-32.), (sign*(80.-k*.68), h-13., z0-57.),
                     (sign*72., h-28., z0-88.)], rng.uniform(5.2, 7.4), 2)

    # Follow the forehead in millimetres. At the part the two banks start
    # at different heights. The shallow peak and temples break up the edge.
    def hairline(x):
        base = np.interp(abs(x), [0, 9, 17, 30, 41, 49, 55, 60, 65],
                         [1682., 1683.3, 1683.7, 1681.8, 1678., 1673., 1666., 1655., 1640.])
        return (base + .027*x - 1.12*np.exp(-((x+4.)/6.)**2)
                + 2.75*np.exp(-((x-16.)/4.4)**2) + .94*np.sin(.34*x+.63)
                + .57*np.sin(.77*x-.35))

    # Depth at each root follows the original forehead. Leave a few mm
    # between the first fine filaments and the dense crest of each lock.
    def follicle(x, h):
        d = np.interp(abs(x), [0, 10, 16, 23, 30, 36, 41, 45, 49, 52, 55, 58, 60, 63, 65],
                      [143.7, 143., 141.8, 140.2, 138.1, 135.4, 132.4, 129.3, 125.2,
                       122.9, 119.3, 114.5, 109.3, 101.2, 93.2])
        return d - (.54-.11*ramp(abs(x), 43., 60.))*(h-hairline(x))

    def roots(x, height, lean, rise, width, lane):
        z = follicle(x, height)
        return lock([(x, height-1.7, z-1.42),
                     (x+.6*lean, height+1.6, z+1.48),
                     (x+3.3*lean, height+.52*rise, z+3.65),
                     (x+9.7*lean, height+rise, z+3.1)],
                    width, lane, steps=7 if lane == 6 else 6, tension=.09)

    for x in np.linspace(-50., 50., 56):
        x += rng.uniform(-.63, .63)
        h = hairline(x) + rng.uniform(-.93, 1.23)
        rise = rng.uniform(12., 18.)
        lean = rng.uniform(.73, 1.4)*(1. if x > 16. else -1.)
        roots(x, h+.4, lean, rise, rng.uniform(1.55, 2.39), 6)
        for i in range(2):
            lift = rng.uniform(-3.05, 1.35)
            dx = rng.uniform(-1.9, 1.9)
            roots(x+dx, h+lift, lean*(.66+.25*i), 8.5+1.6*i, rng.uniform(.045, .11), 7)

    # Keep the main sweep deterministic while varying just the short hairs.
    detail = np.random.default_rng(2881)
    for left, right, count in [(-61., -41., 22), (-40., 9., 62), (9., 24., 27),
                               (24., 42., 15), (42., 61., 21)]:
        for x in detail.uniform(left, right, count):
            h = hairline(x) + detail.uniform(-3., 2.4)
            lean = np.sign(x-16.) * detail.uniform(.22, 1.37)
            if abs(x) > 47.:
                lean *= .42
            roots(x, h, lean, detail.uniform(5.2, 11.2), detail.uniform(.045, .106), 7)
    # A handful of tapered wisps curve back over the skin and finish
    # separately. The final points lie above the surface of the forehead.
    for x, drop, side in [(-53, 6., 2.), (-48, 4.8, .9), (-29, 5.4, 2.8),
                          (-17, 4.3, 2.), (-7, 5.1, 1.8), (8, 3.9, -2.2),
                          (14, 5.4, -2.7), (18, 3.8, -1.4), (26, 4.4, -1.6),
                          (33, 6., -2.), (48, 5., -1.6), (53, 7., -1.4)]:
        for i in range(3):
            s = x + detail.uniform(-1.4, 1.3)
            h = hairline(s) + detail.uniform(-.8, 1.4)
            z = follicle(s, h)
            end = h - drop*detail.uniform(.65, 1.12)
            lift = abs(s)/52.
            lock([(s-side, h+8., z+2.6), (s-.36*side, h+3., z+4.4),
                  (s+.28*side, h-.8, z+4.15), (s+side, end, z+4.8+lift)],
                 detail.uniform(.081, .17), 7, steps=6)

    # Irregular, curved groups at the temples. The inner side of each
    # strand starts below the skin and its end merges into the side sweep.
    contour = np.array([(46., 1674., 130.), (52., 1667., 125.), (57., 1660., 118.),
                        (61., 1653., 112.), (64., 1646., 103.), (66., 1637., 97.),
                        (69., 1630., 90.), (70., 1624., 82.), (72., 1614., 74.)])
    for side in (-1., 1.):
        for t in detail.uniform(0., 8., 47):
            x, y, z = [np.interp(t, np.arange(len(contour)), col) for col in contour.T]
            rise = detail.uniform(4.8, 9.6)
            lean = detail.uniform(-.45, 1.9)
            y += detail.uniform(-.6, 1.8)
            for j in range(2):
                offset = detail.uniform(-.55, .8)
                h = y+detail.uniform(-1.1, 1.5)
                lock([(side*(x+offset-1.2), h-1.3, z-.7),
                      (side*(x+offset), h+1.55, z+1.1),
                      (side*(x+.7+lean), h+.7*rise, z+.6-.86*t),
                      (side*(x+1.6+lean), h+rise, z-2.-t)],
                     detail.uniform(.058, .168) if j else detail.uniform(.13, .41),
                     7 if j else 6, steps=5)

    # Light-catching strands run between the wider locks, with a few extending
    # beyond their silhouette. Their roots stay buried in the common base.
    for k in range(80):
        i = 8 + (k//3 % 6) if k % 3 == 0 else k*5 % 8
        g = np.array(banks[i], float)
        arc = np.sin(np.linspace(.17, 2.8, len(g)))
        g[:, 0] += rng.uniform(-6., 6.) + arc*rng.uniform(-5., 4.)
        g[:, 1] += rng.uniform(-3., 3.) + arc*rng.uniform(.6, 6.)
        g[:, 2] += arc*rng.uniform(1., 8.4)
        g[0, 2] -= 8.
        g[-1, 0] *= .96
        g[2:, 1] += rng.uniform(-3., 3.)
        if i in (5, 6):
            g[2:4, 1] -= 4.
        lock(g, rng.uniform(.12, .26) if k%2 else rng.uniform(.4, 1.3),
             7 if k%2 else int(rng.integers(3, 6)))

    # A few hooked, asymmetric wisps at the fringe echo the existing sweep.
    for guide, width in [
        ([(-3,1684,141), (-22,1701,158), (-39,1689,159), (-40,1666,154), (-31,1648,155)], 3.38),
        ([(-10,1682,141), (-29,1698,157), (-43,1683,155), (-45,1663,152), (-39,1653,153)], 1.82),
        ([(-21,1683,134), (-42,1692,152), (-54,1677,146), (-57,1656,142), (-54,1647,141)], 1.54),
        ([(-34,1679,130), (-54,1685,141), (-63,1660,132), (-64,1644,124)], 1.52),
        ([(21,1685,133), (40,1695,149), (48,1675,148), (44,1653,150)], 2.26),
        ([(31,1683,131), (47,1687,143), (56,1664,137), (56,1654,137)], 1.49),
    ]:
        cluster(guide, width, 4)
    # Let the two banks fan backwards as well as outwards. The overlapping
    # curls hide the scalp when looking through the part from either profile.
    for side in (-1., 1.):
        for i in range(5):
            d = i*5.
            offset = side*(5.+d)
            p = np.array([
                (16.+offset*.44, 1686.+d*.3, 137.-d*.26),
                (17.+offset*.72, 1712.+d*.2, 144.-d*.66),
                (13.+offset, 1731.-(side+1.)*3., 129.-d*.4),
                (4.+offset*1.6, 1740.-d*.23, 104.-d*.54),
                (6.+offset*2., 1737.-d*.35, 78.-d*.77),
                (9.+offset*2., 1721.-d*.3, 50.-d*.45),
            ])
            p[1:] += rng.uniform(-2.7, 2.7, (5, 3))
            cluster(p, rng.uniform(5.2, 7.4), 2)
        # Small, wind-swept tips cross the larger arcs instead of tracing
        # one continuous ridge around the hair.
        for k in range(13):
            i = k % 5
            z = 142. - k*4.9
            h = 1704.+i*4.7
            g = np.array([(side*27., h-2., z-12.), (side*43., h+8., z+1.),
                          (side*67., h-1., z-19.), (side*78., h-13., z-27.),
                          (side*82., h-17., z-37.)])
            g[1:] += rng.uniform(-3.5, 3.5, (4, 3))
            lock(g, rng.uniform(.50, 1.38), int(rng.integers(3, 6)))
            lock(g + rng.normal(0., 1.35, g.shape), rng.uniform(.12, .24), 7)

    # Stagger smaller curls going back from the part, crossing the longer
    # left sweep at an angle. The low, off-axis tips soften its straight seam.
    for i in range(16):
        x0 = 11.-.45*i
        f = .52*i
        g = np.array([(x0, 1685.+f, 138.-.4*i), (x0-3., 1703.+f, 153.-.58*i),
                      (x0-12., 1724.+f, 149.-1.3*i), (x0-22., 1731.+f, 127.-.72*i),
                      (x0-29., 1730.+f, 110.-.68*i), (x0-38., 1722.+f, 96.-.8*i)])
        g[1:] += rng.uniform(-3., 3., (5, 3))
        lock(g, rng.uniform(1., 2.25), int(rng.integers(1, 6)))
        lock(g + rng.normal(0., 1.35, g.shape), rng.uniform(.1, .28), 7)

    # Short irregular strokes soften the temple fade, with an unobstructed ear.
    for sign in (-1., 1.):
        for k in range(20):
            z = 66. + k*1.96
            y = 1614. + .72*(z-66.) + rng.uniform(-3., 3.)
            x = 74.-.17*(z-66.)
            lock([(sign*(x-1.6), y, z), (sign*(x+.88), y+6., z-1.4),
                  (sign*(x+2.1), y+13., z-5.), (sign*(x+2.4), y+17., z-8.)],
                 rng.uniform(.095, .28), 7, steps=7)
    for k in range(10):
        x = 15. + rng.uniform(-2.6, 3.6)
        lock([(x, 1682., 142.), (x+1., 1687., 146.), (x-4., 1697., 153.),
              (x-7., 1705., 150.)], rng.uniform(.13, .38), 7, steps=9)

    curves = np.asarray(points)
    x, y, z = curves.T
    curves[:, 1] -= 4.5*ramp(y, 1729., 1751.)*ramp(z, 82., 112.)*ramp(np.abs(x), 34., 5.)
    hair.xyz = np.vstack([hair.xyz, curves*.001])
    hair.uv = np.vstack([hair.uv, uvs])
    hair.weights = np.vstack([hair.weights, np.repeat(hair.weights[:1], len(points), axis=0)])


def skin_tint(xyz):
    """Linear RGB vertex colour. Keep the neck, hands and feet neutral."""
    x, y, z = (xyz*1000.).T
    x = np.abs(x)

    def area(cx, cy, w, h):
        return (np.exp(-.5*(((x-cx)/w)**2+((y-cy)/h)**2))*ramp(z, 81, 119))[:, None]
    tint = np.ones_like(xyz)
    tint -= area(40, 1593, 16, 12)*[.04, .064, .048]
    tint -= area(32, 1609, 13, 5)*[.078, .025, .017]
    tint -= area(31, 1625, 16, 3.7)*[.068, .054, .048]
    tint -= area(10, 1556, 12, 5)*[.019, .042, .047]
    tint -= area(26, 1557, 4, 4)*[.097, .14, .10]
    tint -= area(7, 1581, 12, 7)*[.00, .074, .068]
    tint -= area(12, 1533, 30, 15)*[.074, .04, .009]
    tint -= area(29, 1647, 24, 15)*[.018, .03, .061]
    # Low-frequency warm/cool breakup varies across the two cheeks and temples.
    asym = np.sin(xyz[:, 0]*132. + y*.28) * np.cos(y*.47 - z*.31)
    tint -= area(37, 1598, 23, 29)*(1. + asym[:, None])*[.015, .025, .016]
    return np.clip(tint, 0., 1.)


def brown_iris(size):
    """Paint original paired iris discs in the existing high-poly eye UV layout."""
    # Eye geometry also has unused transparent helper islands near (0.93, 0.93).
    v, u = (np.indices((size, size)) + .5) / size
    pixels = np.zeros((size, size, 4), dtype=np.uint8)
    for i, (cx, cy) in enumerate(((.289, .701), (.710, .300))):
        dx, dy = (u-cx)/.107, (v-cy)/.109
        r = np.hypot(dx, dy)
        theta = np.arctan2(dy, dx) + i * .26
        active = r < 2.56
        # Slight variation in radial fibres, limbal ring and the inner amber collar.
        f = (np.sin(66*theta + 2*np.sin(11*theta) + 3*r) +
             .75*np.sin(111*theta + 1.94*r + .37*np.sin(15*r)) +
             .55*np.cos(151*theta + 3*np.sin(18*theta) - 3*r))
        collar = np.exp(-((r-.52-.025*np.sin(23*theta))/.087)**2)
        light = 1. - .18*np.clip(-dy, -.8, .8) + .075*f + .13*collar
        iris = light[:, :, None]*[88, 57, 39]
        pupil = 1. - ramp(r, .389, .451)
        iris += (np.array([20., 15., 15.]) - iris)*pupil[:, :, None]
        iris += (np.array([39., 28., 22.]) - iris)*ramp(r, .77, .977)[:, :, None]
        shade = 1. - .14*ramp(r, 1., 2.2) - .11*ramp(-dy, .05, 1.)
        white = shade[:, :, None]*[214, 206, 198]
        white[:, :, 1:] -= (10.*ramp(r, 1.55, 2.17))[:, :, None]
        rgb = iris + (white - iris)*ramp(r, .968, 1.044)[:, :, None]
        pixels[active, :3] = np.clip(rgb[active], 0, 255).astype(np.uint8)
        pixels[active, 3] = 255
    return pixels


def cornea_normals(positions, normals):
    """Shade the clear coat above the recessed iris as a convex cornea."""
    origin = np.column_stack([np.sign(positions[:, 0])*.0296, np.full(len(positions), 1.6196),
                              np.full(len(positions), .134)])
    radial = positions-origin
    radial /= np.linalg.norm(radial, axis=1, keepdims=True)
    mix = np.clip((positions[:, 2:3]-.136)/.005, 0., 1.)
    normals += (radial-normals)*mix
    return normals / np.linalg.norm(normals, axis=1, keepdims=True)


def hair_normals(positions, normals):
    """Round the shading across neighboring hair cards, keeping their strand relief."""
    center = np.array([0., 1.645, .041])
    shape = np.array([.077, .105, .106])
    outward = (positions-center) / shape**2
    outward /= np.linalg.norm(outward, axis=1, keepdims=True)
    outward[np.einsum("ij,ij->i", outward, normals) < 0] *= -1.
    blend = .60 - .15*ramp(positions[:, 1:2], 1.656, 1.712)
    normals += blend*(outward-normals)
    return normals / np.linalg.norm(normals, axis=1, keepdims=True)
