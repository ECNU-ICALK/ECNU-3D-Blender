# SPDX-License-Identifier: MIT
import json
from math import cos, radians, sin


def camera(name, pos, yaw, pitch, focal):
    y, p = map(radians, (yaw, pitch))
    return [name, *pos, sin(y) * cos(p), cos(y) * cos(p), sin(p), focal]


cams = {
    74: camera("中北校区 · 华夏路全景", (515, -93, 221), -64, -32, 22),
    75: camera("丽娃河 · 历史建筑群", (73, -124, 106), 23, -28, 23),
    76: camera("理科大楼 · 双塔", (-43, -57, 108), -53, -23, 31),
}
if __name__ == "__main__":
    print(json.dumps(cams, ensure_ascii=False, indent=1))
