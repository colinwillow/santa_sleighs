"""NICK'S CHOPPER (Colin, Dec 28: "this version of Santa definitely rides a chopper, bad ass thick boy"). python3 docs/vision/gen_chopper.py [name ...]"""
import subprocess,json,base64,sys,concurrent.futures as cf
R='images/feedback/push/';O=R+'chopper/'
B=("Hand-drawn adult animation film frame in exactly the style of the first picture: uneven bold ink outlines, flat muted colors, big hard-edged shadow shapes, dark green-gray winter night, one cold fluorescent tube and one warm window as the only lights, shabby late 1970s small town. The rider is the big haggard Santa of the first and second picture: huge heavy body, tiny head, cream shirt with rolled sleeves, suspenders, red pants, red hat with goggles pushed up, cigar, unimpressed half shut eyes. "
 "He rides a big heavy homemade chopper motorcycle: long raked front fork, fat rear tire with snow chains, low seat, thick two-cylinder engine, invented by him, no brand, no logo, no lettering. Correct mechanics, both wheels round, both hands on the grips, boots forward on the pegs. No text. ")
P={'1_sleigh':B+"The body of the bike is made of an OLD SLEIGH: worn red wooden sleigh panels as tank and rear fender, curled iron runners sweeping forward along the front fork, brass sleigh bells on the bars, one round headlamp. The brown sack strapped upright behind him like a passenger. Seen from low at the front three-quarter, parked in front of his open garage, engine idling, exhaust smoke in the cold.",
 '2_boiler':B+"The engine is a HOUSE FURNACE: a fat cast iron boiler between his knees with a glowing orange little door, copper pipes, a pressure gauge, two upright stovepipes as exhausts puffing smoke, milk bottles in a rack on the side. Side view, he rides down the snowy main street at night, snow spraying.",
 '3_antlers':B+"The high handlebars are a pair of real huge REINDEER ANTLERS with leather grips, sheepskin on the seat, black dented tank with dull red flames painted by hand, long fishtail exhausts, a shotgun in a leather scabbard along the fork. Low view straight from ahead and slightly to the side, he comes toward us out of the dark, the headlamp glaring, hat blown back.",
 '4_sidecar':B+"With a SIDECAR: half a rusty bathtub on a ski, in it the small grumpy green elf of the last picture with aviator goggles, holding on for dear life, a belt-fed toy gun mounted on the tub's edge. They take a snowy curve hard, the sidecar's ski lifted off the ground, snow flying, evil wind-up toys chasing far behind."}
def go(n):
    c=['curl','-s','-m','105','-X','POST','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer dummy','--form-string','model=gpt-image-2.6-sunburst','-F','image[]=@'+R+'vision2/6_old_man.jpg','-F','image[]=@'+R+'santa_ref/three_quarter.png']
    if n[0]=='4': c+=['-F','image[]=@'+R+'loading2/roger_ref.jpg']
    c+=['--form-string','size=1536x1024','--form-string','quality=medium','--form-string','prompt='+P[n]]
    j=json.loads(subprocess.run(c,capture_output=True).stdout or b'{}')
    if not j.get('data'): return n,str(j.get('error') or j)[:260]
    open(O+n+'.png','wb').write(base64.b64decode(j['data'][0]['b64_json']));return n,'ok'
if __name__=='__main__':
    with cf.ThreadPoolExecutor(4) as e:
        for r in e.map(go,sys.argv[1:] or P): print(r)
