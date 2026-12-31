#!/bin/sh
# scripts/review.sh <tag>   20 positions, phone and desktop
D=/home/claude/work/shots/$1; rm -rf $D; mkdir -p $D
P=0,0.4,0.75,1.0,1.3,1.6,2.05,2.35,2.75,3.35,3.7,4.3,4.75,5.35,5.7,6.3,6.8,7.2,8.16,8.52
node scripts/shoot.mjs $D/d 1440x900 "http://localhost:5199/?high" $P & node scripts/shoot.mjs $D/m 390x844 "http://localhost:5199/" $P; wait
f() { for t in $(echo $P | tr , ' '); do echo $D/$1/$t.png; done; }
python3 scripts/sheet.py $D/d1.jpg 3 $(f d | head -9); python3 scripts/sheet.py $D/d2.jpg 3 $(f d | tail -11); python3 scripts/sheet.py $D/m.jpg 10 $(f m)
