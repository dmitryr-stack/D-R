"""One explicitly authorized Gemini Free Tier test, using fictional QA input only."""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

MODEL = "gemini-3.5-flash-lite"
URL = "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent"
MARKER = "DR_GEMINI_OK"
PROMPT = ("Fictional mobile-first web application: automated tests pass, but a real phone and live production "
          "data isolation are unverified. In Russian suggest two actionable release acceptance tests; "
          "do not claim to have audited code or verified anything. Return a JSON object with marker "
          "exactly DR_GEMINI_OK and recommendation as a short string.")
PAYLOAD = {"contents":[{"parts":[{"text":PROMPT}]}],
           "generationConfig":{"maxOutputTokens":500,"temperature":0.1,
                               "thinkingConfig":{"thinkingLevel":"MINIMAL"},
                               "responseMimeType":"application/json"}}
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, "Redirect refused", headers, fp)

def call(key):
    request = urllib.request.Request(URL, data=json.dumps(PAYLOAD).encode(),
        headers={"x-goog-api-key":key,"Content-Type":"application/json"}, method="POST")
    start = time.monotonic()
    try:
        with urllib.request.build_opener(NoRedirect()).open(request,timeout=60) as response:
            raw=response.read(1000001)
            if len(raw)>1000000: raise ValueError("Too large")
            data=json.loads(raw)
        usage=data.get("usageMetadata") or {}
        version=data.get("modelVersion","")
        if not isinstance(version,str) or not re.fullmatch(r"gemini-3\.5-flash-lite(?:-[a-zA-Z0-9._-]+)?",version):
            return {"status":"HALT","reason":"Unexpected model identity"}
        parts=data["candidates"][0]["content"]["parts"]
        body="".join(p.get("text","") for p in parts if not p.get("thought"))
        result=json.loads(body)
        recommendation=result.get("recommendation")
        marker=result.get("marker")==MARKER
        valid=marker and isinstance(recommendation,str) and 0<len(recommendation)<=1600
        counts={k:usage[k] for k in ("promptTokenCount","candidatesTokenCount","thoughtsTokenCount","totalTokenCount")
                if isinstance(usage.get(k),int) and not isinstance(usage.get(k),bool)}
        return {"status":"PASS" if valid else "NO_VALID_ANSWER","model":version,"marker_pass":marker,
                "seconds":round(time.monotonic()-start,2),"usage":counts,
                "recommendation":recommendation[:1000] if valid else None,
                "cost_note":"Free Tier per owner confirmation and published tariff; response does not report billing."}
    except urllib.error.HTTPError as error:
        return {"status":"RATE_LIMIT" if error.code==429 else "FAIL","http_status":error.code,
                "seconds":round(time.monotonic()-start,2)}
    except (OSError,ValueError,TypeError,KeyError,IndexError):
        return {"status":"FAIL","reason":"Invalid or unavailable response","seconds":round(time.monotonic()-start,2)}

if __name__=="__main__":
    key=os.environ.get("GEMINI_API_KEY","").strip()
    result=call(key) if key else {"status":"NOT_RUN","reason":"GEMINI_API_KEY missing"}
    print("DR_GEMINI_RESULT "+json.dumps(result,ensure_ascii=True))
    sys.exit(0 if result["status"]=="PASS" else 1)
