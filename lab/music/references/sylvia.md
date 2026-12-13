# Sylvia · listening notes

Arthur Verocai, *Arthur Verocai* (1972). The [Warner Music Brasil
recording](https://www.youtube.com/watch?v=qZF1eXsuznA) credits Oberdan
on flute. The source for this pass was a 183.24 second stereo Opus
stream. Times refer to that recording.

In his [Red Bull Music Academy interview](https://www.redbullmusicacademy.com/lectures/arthur-verocai-seriado-serials/)
Verocai describes four trumpets and a flute, low violin writing, minor
seconds, toms and cymbals, freely played samba percussion and Oberdan's
closing improvisation. These are recollections by the arranger. The
transcriber cannot distinguish four individual trumpet players.

## What to listen for

| Time | Observation | Decision for Vento de Dentro |
| --- | --- | --- |
| 0:00–0:06 | A, G, F, D and C stand out in the first bar. The upper notes recur over moving low attacks. | Let two guitar strings ring while the inner part changes. |
| 0:06–0:25 | The drum pulse settles around 6.35 s. Bass and guitar attacks sit differently against it. | Let the bass anticipate the thumb and delay the offbeats slightly. |
| 0:25–0:45 | Both passes flag brass near 24.9 s. The prominent pitch classes change as the bass moves. | Answer the flute in four parts around the house shot. |
| 0:55–1:48 | Both passes flag sustained strings near 55 s. D recurs under changing upper voices. | Bring the strings in from below, with B and C overlapping briefly. |
| 2:03–2:34 | The model assigns several high phrases to different families on separate passes. | Give the flute room for a short ornament before the last brass answer. |
| 2:34–end | The mix transcription misses the expected final flute label. Recheck against the recording. | End the new line quietly over a change from E minor to E major. |

## Measurements and limits

[Demucs](https://github.com/facebookresearch/demucs) produced six
estimates. The piano estimate measured about −79 dBFS stereo RMS. The
listening map omits this channel and labels the vocal estimate as a
possible solo line. Channel leakage is possible
and the labels are uncertain.

The [YourMT3+](https://arxiv.org/abs/2407.04822) MoE multi-channel
checkpoint returned uniform note velocity. The listening copy estimates
emphasis from the loudest 10 ms stereo RMS window in the first 80 ms of
each note relative to that channel's 90th percentile. Overlapping notes
share energy. The comparison below counts a matching pitch within 80 ms
in the chosen stem, allowing the predicted instrument family to change.
Several notes may share a match. This measures agreement, not accuracy.

| Mix label | Events | Also detected | Compared against |
| --- | ---: | ---: | --- |
| Guitar | 2786 | 1688 | guitar |
| Bass | 158 | 111 | bass |
| Strings | 969 | 406 | other |
| Brass | 32 | 20 | other |
| Pipe | 34 | 17 | other |
| Voice, uncertain | 193 | 15 | vocals |
| Drums | 742 | 341 | drums |

The remaining piano, distorted guitar and pad predictions stay in the
raw mix MIDI. Of the 111 matching bass events, 58 have pitch class D.
This suggests a recurring pedal. It does not establish a single key or
a chord-by-chord transcription.

[Librosa beat tracking](https://librosa.org/doc/latest/generated/librosa.beat.beat_track.html)
on the percussion stem placed 513 pulses between 6.35 and 174.05 s.
Grouping pairs as quarters gives 86.7 BPM over the first 32 intervals
and 94.2 over the last 32. Treat 4/4 as an editorial choice. On the mix
alone the tracker preferred approximately 123 BPM.

Among matching attacks near those pulses, the guitar median was 17 ms
early and the bass 44 ms early. This uses 367 guitar and 91 bass attacks
after collapsing attacks within 45 ms and excluding distances of 78 ms
or more. Model onset errors, separation and beat detection all affect
these estimates. The new score uses a smaller offset and its own tempo
curve. Its instrumental loudness range measured 8.7 LU using FFmpeg
EBU R128, compared with 6.5 LU for the previous score at `6b85f3f`.
