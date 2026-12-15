"""Verify committed projection bytes and approved public schema, not controller authorization."""
import hashlib
from pathlib import Path
from audit_export_fields import read_json
from check_projection_integrity import validate

ROOT=Path(__file__).resolve().parents[1]
def main():
    payload=(ROOT/"data.js").read_bytes()
    receipt=read_json((ROOT/"data-receipt.json").read_text())
    if not isinstance(receipt,dict) or set(receipt)!={"schemaVersion","dataSha256"} or type(receipt["schemaVersion"]) is not int or receipt["schemaVersion"]!=1:
        raise ValueError("Invalid public delivery receipt")
    if receipt["dataSha256"]!=hashlib.sha256(payload).hexdigest():
        raise ValueError("Delivered projection differs from receipt")
    validate(payload)
    print("Delivered projection: checksum, approved field types and references passed.")
if __name__=="__main__":
    try:
        main()
    except Exception:
        raise SystemExit("Delivered projection failed validation.") from None
