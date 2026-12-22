"""Room 607 performance, baked to ordinary glTF tracks. Time is in seconds.

The ankle targets describe contacts, not procedural player movement. A planted
foot stays in room space while the pelvis passes it. The hub of the hip arc is
inside the bed edge. The near leg leads, leaving time for the far foot to clear
the duvet before the shoulders lower.
"""
from dataclasses import dataclass

import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.spatial.transform import Rotation

DURATION = 11.4
IDENTITY = np.eye(3)
UP = np.array([0., 1., 0.])
FORWARD = np.array([0., 0., 1.])
ANKLE = .0717


def curve(rows):
    data = np.array(rows)
    return PchipInterpolator(data[:, 0], data[:, 1:], extrapolate=False)


def unit(v):
    return v / np.linalg.norm(v)


def smooth(x):
    u = min(1., max(0., x))
    return u*u*(3-2*u)


def ramp(t, a, b):
    return smooth((t-a)/(b-a))


def mix(a, b, amount):
    return a + (b-a)*amount


def angles(yaw=0, pitch=0, roll=0):
    return Rotation.from_euler("YXZ", [yaw, pitch, roll], degrees=True).as_matrix()


def frame(axis, hint):
    x = unit(axis)
    z = unit(np.cross(x, hint))
    return np.stack((x, np.cross(z, x), z), axis=1)


def solve(proximal, distal, target, pole):
    """Two links of fixed length with an explicit bend plane, including twist."""
    a, b = np.linalg.norm(proximal), np.linalg.norm(distal)
    d = np.clip(np.linalg.norm(target), abs(a-b)+.0001, a+b-.0001)
    direction = unit(target)
    side = unit(pole - direction * np.dot(pole, direction))
    x = (a*a - b*b + d*d) / (2*d)
    mid = direction*x + side*np.sqrt(max(0, a*a - x*x))
    end = direction*d - mid
    bind_axis = np.cross(proximal, distal)
    axis = np.cross(mid, end)
    return (frame(mid, axis) @ frame(proximal, bind_axis).T,
            frame(end, axis) @ frame(distal, bind_axis).T)


# Each step runs from the last toe contact to the next heel contact. Times
# are frame indices in the 30 Hz bake, distances in metres and angles in degrees.
@dataclass(frozen=True)
class Step:
    lift: int
    land: int
    x: float
    z: float
    yaw: float
    toe: float
    heel: float
    height: float
    push_frames: int = 4
    floor: float = 0.
    sidestep: float = 0.


RATE = 30
TOE = np.array([0., -.070, .180])
HEEL = np.array([0., -.070, -.032])
STANCE = {1: (1.065, 1.57, 217), -1: (1.265, 1.409, 208)}
# Pass the loose slippers on their left and step onto the 12 mm rug.
STEPS = {
    1: [Step(16, 29, .783, 1.174, 214, 12, 7, .045),
        Step(44, 57, .329, .114, 188, 32, 10, .044, 5, floor=.012, sidestep=.059),
        Step(73, 85, .434, -.600, 196, 23, 7, .042, 5),
        Step(101, 112, .784, -.65, 276, 9, 4, .033)],
    -1: [Step(31, 43, .70, .584, 201, 27, 9, .044),
         Step(58, 71, .569, -.272, 174, 28, 9, .044, 5, sidestep=.059),
         Step(88, 99, .716, -.876, 225, 19, 5, .039, 5),
         Step(114, 121, .825, -.918, 264, 6, 2, .025)],
}


def ease(t, start, end):
    u = min(1., max(0., (t-start)/(end-start)))
    return u*u*u*(10.-15.*u+6.*u*u)


# Time, pelvis x/y/z, heading, pelvis pitch, chest pitch, head pitch, gaze
# relative to heading, lateral lean. Cubic tangents carry the weight across
# intermediate keys. The approach and seated movement meet at a full stop.
def arc(rows):
    d = np.asarray(rows)
    return CubicSpline(d[:, 0], d[:, 1:], bc_type="clamped", extrapolate=False)


STOP = [.836, .916, -.788, 270., 0., 3.6, 10.5, -6., .0]
APPROACH = arc([
    (0, 1.16, .920, 1.52, 211, 0, 2.25, 5, -3, 0),
    (.24, 1.177, .919, 1.509, 211, 0, 2.7, 6, -4, .3),
    (.50, 1.19, .913, 1.46, 213, 1, 4.5, 6.5, -5, 1.25),
    (.72, 1.154, .908, 1.392, 215, 1.5, 5, 5.6, -4, .6),
    (.967, 1.028, .891, 1.275, 214, 1.6, 4.5, 4.2, -4, -.8),
    (1.20, .840, .911, 1.075, 206, 1.3, 4.6, 3.5, -4, -1.1),
    (1.433, .712, .883, .813, 201, 1.6, 4, 4, -5, .6),
    (1.67, .578, .916, .551, 197, 1.4, 4.4, 5, -6, 1.25),
    (1.90, .444, .885, .296, 189, 1.6, 4, 5.7, -7, -.45),
    (2.13, .410, .921, .029, 181, 1.4, 4.6, 6.6, -6, -1.1),
    (2.367, .465, .890, -.197, 178, 1.6, 4.0, 7.5, -4, .45),
    (2.59, .500, .911, -.366, 178.2, 1.4, 4.3, 8.5, -1, 1.1),
    (2.833, .493, .894, -.526, 181, 1.2, 4, 9.2, 8.5, 0),
    (3.07, .53, .914, -.641, 195, 1, 3.9, 9, 17, -1.7),
    (3.30, .625, .901, -.739, 220, 1, 3.2, 8, 15.2, -.5),
    (3.50, .698, .915, -.781, 244, .7, 3.6, 8.8, 7.1, 1.45),
    (3.70, .77, .909, -.777, 262, .3, 3.2, 9.8, -.2, 0),
    (3.87, .818, .914, -.781, 268.5, 0, 3.55, 10.1, -4.7, -.58),
    (4.10, *STOP),
])

# The sit and subsequent bed performance retain the supporting hand and
# leg-lift cues authored in the first take.
BED = curve([
    (4.10, *STOP),
    (4.36, *STOP),
    (4.63, .873, .891, -.794, 270, 4, 17, 14, -13, 1),
    (4.93, .974, .814, -.798, 270, 6, 25, 13, -8, 1.5),
    (5.33, 1.167, .703, -.795, 270, -2, 18, 11, -2, .4),
    (5.51, 1.209, .704, -.793, 270, -9, 9, 13, -1, .2),
    (5.76, 1.225, .711, -.79, 270, -11, 4, 18, 2, 0),
    (6.02, 1.244, .714, -.79, 273, -13, 1, 16, 10, -.5),
    (6.36, 1.333, .697, -.787, 287, -17, -10, 12, 18, -3),
    (6.78, 1.464, .663, -.788, 310, -24, -23, 13, 22, -4),
    (7.18, 1.582, .669, -.793, 330, -29, -28, 14, 14, -3),
    (7.59, 1.722, .664, -.839, 348, -35, -33, 14, 6, -1),
    (7.96, 1.834, .652, -.894, 354, -44, -39, 16, 4, 1),
    (8.25, 1.884, .659, -.956, 356, -51, -46, 15, 4, 2),
    (8.70, 1.916, .676, -.996, 357, -62, -57, 16, 5, 2),
    (9.19, 1.94, .676, -1.02, 358, -79, -76, 12, 6, 1),
    (9.65, 1.942, .678, -1.023, 358, -87, -86, -3, 8, 0),
    (9.86, 1.943, .682, -1.024, 358, -87, -85, -5, 9, .4),
    (10.24, 1.942, .682, -1.024, 358, -87, -85, -7, 10, 0),
    (DURATION, 1.942, .682, -1.024, 358, -87, -85, -7, 10, 0),
])

# (x, y, z, heading, dorsiflexion, roll), in each case from a fixed plant.
SWEEP = {
    1: curve([
        (5.7, .784, ANKLE, -.65, 276, 0, 0),
        (5.97, .77, .142, -.605, 281, 11, -2),
        (6.35, .786, .36, -.375, 304, 10, -4),
        (6.78, 1.047, .675, -.078, 329, -11, -6),
        (7.10, 1.362, .751, .014, 346, -31, -4),
        (7.53, 1.83, .789, -.124, 359, -40, 0),
        (8.08, 2.073, .72, -.298, 367, -44, 4),
        (8.49, 2.123, .691, -.30, 371, -43, 5),
        (9.14, 2.122, .674, -.215, 372, -58, 7),
        (9.95, 2.115, .668, -.169, 377, -69, 10),
        (DURATION, 2.115, .668, -.169, 377, -69, 10),
    ]),
    -1: curve([
        (5.7, .825, ANKLE, -.918, 264, 0, 0),
        (5.84, .825, ANKLE, -.918, 264, 0, 0),
        (6.43, .777, .192, -.791, 275, 17, 1),
        (6.85, .806, .418, -.504, 302, 10, 3),
        (7.24, 1.012, .674, -.211, 323, -14, 5),
        (7.63, 1.365, .771, -.103, 333, -34, 1),
        (8.03, 1.625, .711, -.126, 346, -50, -4),
        (8.65, 1.754, .662, -.205, 348, -58, -5),
        (9.64, 1.765, .66, -.177, 348, -70, -8),
        (10.22, 1.764, .658, -.179, 344, -71, -10),
        (DURATION, 1.764, .658, -.179, 344, -71, -10),
    ]),
}


def foot(t, sign):
    if t >= 5.7:
        v = SWEEP[sign](t)
        return v[:3], angles(*v[3:])
    tick = t*RATE
    x, z, yaw = STANCE[sign]
    floor = 0.
    for step in STEPS[sign]:
        start, end, pre = step.lift, step.land, step.push_frames
        if tick <= start-pre:
            break
        if tick < end+2:
            u = min(1., max(0., (tick-start)/(end-start)))
            s = .76*smooth(u)+.24*ease(u, 0., 1.)
            h = mix(yaw, step.yaw, s)
            lift = np.sin(np.pi*u)**2
            # Roll around a fixed toe before release. On landing, plant the
            # heel in world space and carry the sole onto the floor.
            push = step.toe*smooth((tick-start+pre)/(pre+2.8))*(1-ease(u, .17, .75))
            catch = -step.heel*ease(u, .46, .93)*(1-ease(tick, end, end+2))
            roll = TOE - angles(0, push) @ TOE + HEEL - angles(0, catch) @ HEEL
            lateral = step.sidestep or .013*sign
            y = ANKLE + step.height*lift + mix(floor, step.floor, ease(u, 0., 1.))
            pos = np.array([mix(x, step.x, s), y, mix(z, step.z, s)])
            pos += angles(h) @ (roll + np.array([lateral*lift, 0., 0.]))
            return pos, angles(h, push+catch, sign*lift*2.2)
        x, z, yaw, floor = step.x, step.z, step.yaw, step.floor
    return np.array([x, ANKLE+floor, z]), angles(yaw)


@dataclass
class Pose:
    hip: np.ndarray
    rot: dict
    pos: dict
    blink: float


def torso(actor, t):
    x, y, z, heading, tilt, chest, nod, gaze, lean = APPROACH(t) if t < 4.10 else BED(t)
    # Steady steps use the room's 1.25 m/s pace. The head and shoulders
    # anticipate the turn, then the pelvis follows under the loaded leg.
    active = ease(t, .34, .96)*(1.-.49*ease(t, 2.14, 2.91)-.51*ease(t, 3.07, 4.07))
    first, second = STEPS[1][:2]
    phase = 2*np.pi*(t*RATE-first.land)/(second.land-first.land)
    swing = active*np.cos(phase)
    turning = ease(t, 2.58, 3.14)*(1-ease(t, 3.26, 3.91))
    breath = np.sin(t*1.56 + .6)
    # The thick fold in front of the pillow supports the upper back.
    support = ramp(t, 8.82, 9.68)
    pelvis = angles(heading-3.1*swing, tilt, lean*.4)
    hip = np.array([x, y, z])
    # Keep each thigh within reach of its ankle without snapping into a
    # straight knee. Ease the pelvis down over the last 5 mm of extension.
    if t < 4.6:
        for sign, side in [(1, "l"), (-1, "r")]:
            offset = pelvis @ (actor.joints["thigh_"+side]-actor.joints["pelvis"])
            ankle, _ = foot(t, sign)
            d = hip + offset - ankle
            limit = np.sqrt(max(0., .850**2-d[0]**2-d[2]**2))
            ceiling = ankle[1]-offset[1]+limit
            hip[1] -= .005*np.logaddexp(0., (hip[1]-ceiling)/.005)
    turn = 3.6*swing + 6.8*turning
    chest += breath*.70
    rotation = {
        "Root": IDENTITY, "pelvis": pelvis,
        "spine_01": angles(heading+turn*.12-1.55*swing, mix(tilt, chest, .36), lean*.45),
        "spine_02": angles(heading+turn*.54, mix(tilt, chest, .68), lean*.8),
        "spine_03": angles(heading+turn, chest+2.6*support, lean),
        "neck_01": angles(heading, chest, lean*.7) @ angles(gaze*.5, nod*.52-10.7*support),
        "head": angles(heading, chest, lean) @ angles(gaze, nod-1.8*support, lean*-.5),
    }
    for side in ("l", "r"):
        rotation["clavicle_"+side] = rotation["spine_03"] @ angles(0, 0, breath*.56*(1 if side == "l" else -1))
    pos = {"Root": np.zeros(3), "pelvis": hip}
    for bone in actor.names:
        if bone in pos:
            continue
        parent = actor.parent[bone]
        if parent in rotation:
            pos[bone] = pos[parent] + rotation[parent] @ (actor.joints[bone] - actor.joints[parent])
    return hip, rotation, pos, heading, active*np.cos(phase-.15)


# Left palm takes weight on the mattress. Right wrist crosses toward the lap.
# The book sits at x 1.42, z -1.25, on the opposite side of the pivot.
WRISTS = {
    1: curve([
        (4.16, .77, .891, -.526), (4.62, .762, .853, -.497),
        (4.97, .927, .769, -.491), (5.26, 1.171, .676, -.527),
        (5.46, 1.236, .647, -.532), (5.91, 1.238, .655, -.536),
        (6.27, 1.385, .699, -.525), (6.65, 1.734, .659, -.614),
        (6.97, 1.942, .634, -.76), (7.32, 2.057, .641, -.94),
        (7.64, 2.151, .696, -1.053), (8.19, 2.19, .714, -1.082),
        (8.86, 2.204, .717, -1.076), (9.43, 2.214, .72, -1.039),
        (10.21, 2.208, .718, -1.034), (DURATION, 2.208, .718, -1.034),
    ]),
    -1: curve([
        (4.16, .764, .88, -1.055), (4.62, .647, .859, -1.084),
        (4.98, .599, .813, -1.055), (5.27, .774, .767, -.983),
        (5.53, .914, .765, -.932), (5.91, .963, .777, -.916),
        (6.30, 1.077, .819, -.938), (6.75, 1.282, .893, -.812),
        (7.13, 1.392, .935, -.729), (7.68, 1.596, .957, -.734),
        (8.18, 1.705, .931, -.835), (8.71, 1.765, .919, -.952),
        (9.23, 1.793, .897, -1.04), (9.75, 1.806, .893, -1.071),
        (10.41, 1.806, .897, -1.075), (DURATION, 1.806, .897, -1.075),
    ]),
}


def pose(actor, seconds):
    t = np.clip(seconds, 0., DURATION)
    hip, rot, pos, heading, stride = torso(actor, t)
    j = actor.joints
    facing = angles(heading)
    for sign, side in [(1, "_l"), (-1, "_r")]:
        thigh, calf, ankle, ball = [s+side for s in ("thigh", "calf", "foot", "ball")]
        sole, foot_rotation = foot(t, sign)
        # Bend the knees towards the chest through the lift. Once horizontal,
        # the local forward direction points upwards.
        open_leg = ramp(t, 5.64, 6.82) * (1-ramp(t, 7.92, 9.55))
        leg_pole = facing @ angles(sign * (4 + 12*open_leg), -89*ramp(t, 5.7, 8.19)) @ FORWARD
        # Follow the planted toes through the turn. Twisting the shin with
        # the chest would unload the inside edge of the supporting foot.
        toe_axis = foot_rotation @ FORWARD
        toe_axis[1] = 0.
        leg_pole = mix(leg_pole, unit(toe_axis), .64 * (1.-ease(t, 3.93, 4.34)))
        rot[thigh], rot[calf] = solve(j[calf]-j[thigh], j[ankle]-j[calf], sole-pos[thigh], leg_pole)
        rot[ankle] = rot[ball] = foot_rotation

        upper, lower, hand = [s+side for s in ("upperarm", "lowerarm", "hand")]
        clearance = ramp(t, .42, .78) * (1-ramp(t, 3.58, 4.1))
        # Leave space for the outside thigh as it swings around the pivot.
        reach = (ease(t, 2.99, 3.36) * (1.-ease(t, 3.58, 3.99)) if sign == 1 else
                 ease(t, 3.41, 3.77) * (1.-ease(t, 3.93, 4.23)))
        wrist = pos[upper] + facing @ np.array([
            sign*(.08+.015*clearance+.028*reach), -.49+.024*stride**2, .052-sign*.15*stride,
        ])
        sit = ramp(t, 4.16, 4.8)
        wrist = mix(wrist, WRISTS[sign](max(4.16, t)), sit)
        recline = ramp(t, 7.02, 9.1)
        elbow_pole = facing @ np.array([sign*(.42+sit*.33), -.1-recline*(.1 if sign == 1 else .9), -1. + .58*recline])
        rot[upper], rot[lower] = solve(j[lower]-j[upper], j[hand]-j[lower], wrist-pos[upper], elbow_pole)

        # The thumb is an independent axis. Keep palms facing the support
        # instead of spinning them with the forearms as the body changes plane.
        plant = ramp(t, 4.58, 5.43)
        palm_direction = np.array([sign*.015, -1., .085-sign*.22*stride])
        thumb_direction = np.array([0., .055, 1.])
        aim = np.array([sign*.045, -.061 if sign == 1 else -.255 + .199*ramp(t, 6.75, 7.64), .965])
        if sign == -1:
            aim = mix(aim, np.array([.975, .018, .14]), ramp(t, 7.55, 9.64))
        palm_direction = mix(palm_direction, aim, plant)
        thumb = np.array([-sign, 0., 0.])
        if sign == -1:
            thumb = mix(thumb, np.array([.09, .12, -1.]), ramp(t, 7.55, 9.64))
        thumb_direction = mix(thumb_direction, thumb, plant)
        middle = j["middle_01"+side] - j[hand]
        across = j["index_01"+side] - j["pinky_01"+side]
        rot[hand] = facing @ frame(palm_direction, thumb_direction) @ frame(middle, across).T
        for i, finger in enumerate(["index", "middle", "ring", "pinky"]):
            curl = (3.5 + i*1.75)*(1.-plant*.90+recline*.30) + (1.-plant)*3.5
            base = rot[hand]
            for phalanx in (1, 2, 3):
                digit = f"{finger}_0{phalanx}{side}"
                angle = np.deg2rad(-sign * curl * (.72 if phalanx == 1 else 1.0))
                base = Rotation.from_rotvec(unit(facing@thumb_direction)*angle).as_matrix() @ base
                rot[digit] = base
    for name in actor.names:
        if name not in pos:
            parent = actor.parent[name]
            pos[name] = pos[parent] + rot[parent] @ (j[name] - j[parent])
            if name not in rot:
                rot[name] = rot[parent]
    blink = sum(ramp(t, k-.07, k) - ramp(t, k+.025, k+.175) for k in (.34, 3.47, 5.67, 8.51))
    blink += ramp(t, 9.65, 10.38)
    return Pose(hip, rot, pos, float(blink))
