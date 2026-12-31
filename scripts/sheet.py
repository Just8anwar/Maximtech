import sys
from PIL import Image
out,cols,*fs=sys.argv[1:]; cols=int(cols); im=[Image.open(f).convert('RGB') for f in fs]; w,h=im[0].size; r=-(-len(im)//cols)
S=Image.new('RGB',(w*cols,h*r))
for i,m in enumerate(im): S.paste(m,((i%cols)*w,(i//cols)*h))
k=min(1,2400/S.width); S.resize((int(S.width*k),int(S.height*k)),Image.LANCZOS).save(out,quality=88)
