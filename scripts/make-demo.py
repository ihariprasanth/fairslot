from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import subprocess, textwrap, imageio_ffmpeg

root=Path(__file__).resolve().parents[1]
frames=root/'artifacts'/'frames'
frames.mkdir(exist_ok=True)
font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',25)
small=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',16)
clips=[
 ('overview.jpg','FairSlot: a local appointment planner for peer tutoring and community sessions. All example aliases are fictional.',12),
 ('matching.jpg','This actual browser run schedules both requests. First-fit schedules only one. Residual matching moves the flexible request to 09:30.',18),
 ('capacity.jpg','The tutoring example starts with 4 scheduled and 3 waiting. Adding one seat per slot recompiles the source and schedules all 7.',16),
 ('error.jpg','An unknown preference produces a line-specific compiler error. Exports are disabled until the program compiles again.',12),
 ('language.jpg','SlotScript is an original declarative DSL. It parses declarations, validates references and interprets a minimum-cost maximum-flow network.',16),
 ('overview.jpg','Built on 8 December 2026 for Hariprasanth T with OpenAI Codex assistance. No runtime AI, paid API or real booking service. MIT licensed.',12)
]
index=0
for filename,caption,seconds in clips:
    src=Image.open(root/'artifacts'/filename).convert('RGB')
    src.thumbnail((1280,605))
    im=Image.new('RGB',(1280,720),'#102637')
    im.paste(src,((1280-src.width)//2,0))
    draw=ImageDraw.Draw(im)
    for n,line in enumerate(textwrap.wrap(caption,96)):
        draw.text((25,616+n*30),line,font=font,fill='#edfff9')
    draw.text((25,697),'Genuine browser captures, captioned walkthrough. No voice imitation or simulated results.',font=small,fill='#a3cabc')
    for _ in range(seconds):
        im.save(frames/f'{index:03}.png')
        index+=1
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-framerate','1','-i',str(frames/'%03d.png'),'-c:v','libx264','-r','24','-pix_fmt','yuv420p','-movflags','+faststart',str(root/'artifacts'/'fairslot-demo.mp4')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
print(f'{index} seconds; genuine captioned browser captures; no audio.')
