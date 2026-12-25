"""Measure peaks from the actual JS sample buffer. Requires Node and NumPy."""
import subprocess
from pathlib import Path
import numpy as np
root=Path(__file__).parent
js=(root/'core.js').read_text(encoding='utf-8')
for rate in (44100,48000):
    code=js+f"""
    for(const s of 'BEADG')for(let f=0;f<=24;f++)
        process.stdout.write(Buffer.from(samples(strings[s]+f,{rate}).buffer));
    """
    raw=subprocess.check_output(['node','-e',code])
    signals=np.frombuffer(raw,dtype=np.float32).reshape(5,25,-1)
    worst=0
    for cord,ref in zip(signals,[30.867706,41.203445,55,73.416192,97.998859]):
        for fret,wave in enumerate(cord):
            expected=ref*2**(fret/12)
            assert max(abs(wave))<1
            fft=np.abs(np.fft.rfft(wave*np.hanning(len(wave)),262144))
            k=np.argmax(fft)
            a,b,c=np.log(fft[k-1:k+2])
            measured=(k+0.5*(a-c)/(a-2*b+c))*rate/262144
            worst=max(worst,abs(1200*np.log2(measured/expected)))
    print(rate,'Hz, 125 positions, max error (cents)',round(worst,4))
    assert worst<0.25
