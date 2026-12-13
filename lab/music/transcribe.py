"""Run the pinned YourMT3+ Space in a local checkout, without Gradio."""
import os
import sys
from pathlib import Path

os.environ["WANDB_MODE"] = "disabled"
sys.path[:0] = [str(Path.cwd()), str(Path("amt/src").resolve())]
import torch
import numpy as np
from utils.event_codec import FastCodec
from utils.note_event_dataclasses import EventRange, Event
from utils.tokenizer import NoteEventTokenizer
from model_helper import load_model_checkpoint, transcribe, TaskManager

CHECKPOINT = "mc13_256_g4_all_v7_mt3f_sqr_rms_moe_wf4_n8k2_silu_rope_rp_b36_nops@last.ckpt"
ARGS = "-p 2024 -tk mc13_full_plus_256 -dec multi-t5 -nl 26 -enc perceiver-tf -sqr 1 -ff moe -wf 4 -nmoe 8 -kmoe 2 -act silu -epe rope -rp 1 -ac spec -hop 300 -atc 1 -pr 16"


def main(files):
    os.environ["TORCH_FORCE_WEIGHTS_ONLY_LOAD"] = "1"
    with torch.serialization.safe_globals([
        TaskManager, FastCodec, NoteEventTokenizer, EventRange, Event, np.ndarray,
        np.core.multiarray._reconstruct, np.core.multiarray.scalar, np.dtype,
        np.dtypes.Int64DType, np.dtypes.Float64DType, np.dtypes.Int32DType
    ]):
        model = load_model_checkpoint([CHECKPOINT, *ARGS.split()]).cuda()
    with torch.inference_mode():
        for path in files:
            print(transcribe(model, dict(filepath=path, track_name=Path(path).stem)), flush=True)


if __name__ == "__main__":
    main(sys.argv[1:])
