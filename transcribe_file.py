"""Shared local audio decoding for the subtitle service."""
import av
import numpy as np


def read_audio(path):
    resampler = av.AudioResampler(format="fltp", layout="mono", rate=16000)
    chunks = []
    with av.open(str(path)) as container:
        if not container.streams.audio:
            raise ValueError("文件没有音轨")
        for frame in container.decode(audio=0):
            for mono in resampler.resample(frame):
                chunks.append(mono.to_ndarray().ravel())
        chunks.extend(mono.to_ndarray().ravel() for mono in resampler.resample(None))
    if not chunks:
        raise ValueError("音轨为空")
    return np.concatenate(chunks)
