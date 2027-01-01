"""Local Gemini model discovery and optional synthetic receipt check. No account edits."""
import argparse,base64,io,json,os,re,statistics,time,urllib.request,urllib.error
from PIL import Image,ImageDraw,ImageFont

def receipt():
    page=Image.new('RGB',(560,370),'white')
    draw=ImageDraw.Draw(page)
    font=ImageFont.truetype('DejaVuSansMono.ttf',23)
    for i,line in enumerate(['TOKO CONTOH','31/10/2024  19:47','','SAMBAL A               14.500','SAMBAL B               14.500','ES LEMON                3.000','ES SUSU                 5.000','TOTAL                  37.000','TUNAI                  50.000','KEMBALI                13.000']):
        draw.text((40,16+i*33),line,font=font,fill='black')
    out=io.BytesIO()
    page.save(out,'JPEG')
    return base64.b64encode(out.getvalue()).decode()

def request(path,data=None):
    req=urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/'+path,
        data=json.dumps(data).encode() if data else None,
        headers={'x-goog-api-key':os.environ['GEMINI_API_KEY'],'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=35) as response:
        return json.load(response)

def run():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--test',nargs='+',help='3 requests per model, may incur charges')
    args=parser.parse_args()
    if not os.getenv('GEMINI_API_KEY'):
        parser.error('Set GEMINI_API_KEY locally first')
    models={m['name'].removeprefix('models/') for m in request('models?pageSize=1000')['models']
        if 'generateContent' in m.get('supportedGenerationMethods',[]) and m['name'].startswith('models/gemini-')}
    if not args.test:
        print(*sorted(models),sep='\n')
        return
    if any(m not in models or not re.fullmatch(r'[a-zA-Z0-9.-]+',m) for m in args.test):
        parser.error('Unknown model')
    body={'contents':[{'parts':[{'text':'Extract JSON from this receipt. amount: final payable integer IDR, date: YYYY-MM-DD, items: array of integer line prices.'},
        {'inlineData':{'mimeType':'image/jpeg','data':receipt()}}]}],'generationConfig':{'responseMimeType':'application/json','temperature':0}}
    for model in args.test:
        times=[]
        for _ in range(3):
            try:
                start=time.monotonic()
                response=request('models/'+model+':generateContent',body)
                data=json.loads(response['candidates'][0]['content']['parts'][-1]['text'])
                if data==dict(amount=37000,date='2024-10-31',items=[14500,14500,3000,5000]):
                    times.append(time.monotonic()-start)
            except (OSError,KeyError,IndexError,ValueError,TypeError) as error:
                print(model,type(error).__name__,getattr(error,'code',''))
        print(model,len(times),'/ 3 correct, median seconds',round(statistics.median(times),2) if times else '-')

if __name__=='__main__':
    run()
