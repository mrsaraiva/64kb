"""Fetch only the Python modules and checkpoint required by transcribe.py."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import file_digest
from pathlib import Path
from subprocess import run

REV = "5e66c1ea173a8186e0d20432b841d3180cc015b5"
URL = "https://huggingface.co/spaces/mimbres/YourMT3/resolve/" + REV + "/"
SHA256 = "ae38e415c79efd5592dcb9b658cdb99ddb11d4c4e1eaa364cab04a052473fc25"


def fetch(name):
    target = Path(name)
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_suffix(".partial")
    run(["curl", "-fsSL", "--retry", "3", URL+name, "-o", tmp], check=True)
    if name.endswith(".ckpt"):
        with tmp.open("rb") as f:
            if file_digest(f, "sha256").hexdigest() != SHA256:
                raise ValueError("YourMT3+ checkpoint hash mismatch")
    tmp.replace(target)


if __name__ == "__main__":
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(fetch, Path(__file__).with_name("modules.txt").read_text().splitlines()))
