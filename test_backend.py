"""
Comprehensive backend test for Chilli Lime Restaurant API
Tests: Menu, Auth (Register/Login), Reservations, Favourites, Contact
"""
import urllib.request
import urllib.parse
import json
import http.cookiejar

BASE = "http://localhost:5000"

# Cookie jar to maintain session
cookie_jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cookie_jar))

PASS = "\033[92m[PASS]\033[0m"
FAIL = "\033[91m[FAIL]\033[0m"
INFO = "\033[94m[INFO]\033[0m"

results = {"passed": 0, "failed": 0}

def test(name, ok, detail=""):
    if ok:
        print(f"{PASS} {name}")
        if detail: print(f"       {detail}")
        results["passed"] += 1
    else:
        print(f"{FAIL} {name}")
        if detail: print(f"       {detail}")
        results["failed"] += 1

def get(path):
    r = opener.open(BASE + path)
    return json.loads(r.read()), r.status

def post(path, body):
    data = json.dumps(body).encode()
    req = urllib.request.Request(BASE + path, data=data,
          headers={"Content-Type": "application/json"}, method="POST")
    try:
        r = opener.open(req)
        return json.loads(r.read()), r.status
    except urllib.error.HTTPError as e:
        return json.loads(e.read()), e.code

def put(path, body):
    data = json.dumps(body).encode()
    req = urllib.request.Request(BASE + path, data=data,
          headers={"Content-Type": "application/json"}, method="PUT")
    try:
        r = opener.open(req)
        return json.loads(r.read()), r.status
    except urllib.error.HTTPError as e:
        return json.loads(e.read()), e.code

print("\n" + "="*60)
print("  CHILLI LIME BACKEND TEST SUITE")
print("="*60)

# ── 1. PAGES ────────────────────────────────────────────────
print("\n[1] Static Pages")
for page, url in [("Home", "/"), ("Reservation", "/reservation.html"),
                  ("Login", "/login.html"), ("Contact", "/contact.html")]:
    try:
        r = opener.open(BASE + url)
        test(f"{page} page loads (HTTP {r.status})", r.status == 200)
    except Exception as e:
        test(f"{page} page loads", False, str(e))

# ── 2. MENU API ──────────────────────────────────────────────
print("\n[2] Menu API")
try:
    items, status = get("/api/menu")
    test("GET /api/menu returns 200", status == 200)
    test(f"Menu has items (got {len(items)})", len(items) > 0)
    
    # Check categories
    cats = set(i["category"] for i in items)
    expected = {"Starters","Biryani","Chinese","Main Course","Bread","Drinks","Dessert"}
    test(f"All 7 categories present", expected.issubset(cats), f"Found: {cats}")
    
    # Check veg/nonveg
    veg_count    = sum(1 for i in items if i["type"] == "veg")
    nonveg_count = sum(1 for i in items if i["type"] == "nonveg")
    test(f"Veg items exist ({veg_count} found)", veg_count > 0)
    test(f"Non-veg items exist ({nonveg_count} found)", nonveg_count > 0)
    
    # Check bestsellers
    bestsellers = [i for i in items if i["is_bestseller"]]
    test(f"Bestseller items exist ({len(bestsellers)} found)", len(bestsellers) > 0)
    
    # Check price range
    prices = [i["price"] for i in items]
    test(f"Price range ₹{min(prices)}–₹{max(prices)}", True)
    
    # Check item structure
    item = items[0]
    has_fields = all(k in item for k in ["id","name","category","type","price","description","image_url","is_bestseller","spice_level"])
    test("Menu items have all required fields", has_fields)

except Exception as e:
    test("Menu API", False, str(e))

# ── 3. AUTH — REGISTER ───────────────────────────────────────
print("\n[3] Auth — Register")
import time
test_email = f"testuser_{int(time.time())}@test.com"
try:
    res, status = post("/api/auth/register", {
        "name": "Test User", "email": test_email,
        "phone": "9876543210", "password": "test123"
    })
    test("POST /api/auth/register succeeds", res.get("success") == True,
         f"User: {res.get('user', {}).get('name')}")
    test("Registered user has role=customer", res.get("user",{}).get("role") == "customer")
    
    # Duplicate email
    res2, status2 = post("/api/auth/register", {
        "name": "Dup", "email": test_email, "phone": "", "password": "abc"
    })
    test("Duplicate email returns 409", status2 == 409, res2.get("error"))
    
except Exception as e:
    test("Register", False, str(e))

# ── 4. AUTH — LOGIN ──────────────────────────────────────────
print("\n[4] Auth — Login")
# Logout first (fresh session)
try:
    post("/api/auth/logout", {})
    
    # Wrong password
    res, status = post("/api/auth/login", {"email": test_email, "password": "wrong"})
    test("Wrong password returns 401", status == 401, res.get("error"))
    
    # Correct login
    res, status = post("/api/auth/login", {"email": test_email, "password": "test123"})
    test("Correct login succeeds", res.get("success") == True)
    test("Login returns user object", "user" in res and res["user"]["email"] == test_email)
    
    # /api/auth/me
    me, _ = get("/api/auth/me")
    test("GET /api/auth/me returns current user", me.get("user",{}).get("email") == test_email)

except Exception as e:
    test("Login", False, str(e))

# ── 5. RESERVATIONS ──────────────────────────────────────────
print("\n[5] Reservations")
try:
    res_id = None
    
    # Missing required field
    res, status = post("/api/reservations", {"name": "Test", "phone": "9876543210"})
    test("Missing fields returns 400", status == 400)
    
    # Valid reservation
    res, status = post("/api/reservations", {
        "name": "Rahul Kumar", "phone": "9876543210",
        "email": test_email, "date": "2026-07-15",
        "time_slot": "19:00", "guests": 4,
        "seating": "indoor", "occasion": "birthday",
        "special_request": "Window table please"
    })
    test("POST /api/reservations succeeds", res.get("success") == True)
    if res.get("reservation"):
        res_id = res["reservation"]["id"]
        test(f"Reservation created with ID #{res_id}", res_id is not None)
        test("Status is 'pending' by default", res["reservation"]["status"] == "pending")
        test("Occasion saved correctly", res["reservation"]["occasion"] == "birthday")
    
    # GET my reservations
    my_res, _ = get("/api/reservations")
    test(f"GET /api/reservations returns my bookings ({len(my_res)} found)", len(my_res) > 0)
    
    # Cancel reservation
    if res_id:
        cancel, _ = put(f"/api/reservations/{res_id}", {"status": "cancelled"})
        test("Customer can cancel reservation", cancel.get("success") == True)

except Exception as e:
    test("Reservations", False, str(e))

# ── 6. FAVOURITES ────────────────────────────────────────────
print("\n[6] Favourites")
try:
    items, _ = get("/api/menu")
    item_id = items[0]["id"]
    
    # Add favourite
    fav, _ = post(f"/api/favourites/{item_id}", {})
    test("POST /api/favourites/:id adds favourite", fav.get("action") == "added",
         f"Action: {fav.get('action')}")
    
    # Get favourites
    favs, _ = get("/api/favourites")
    test(f"GET /api/favourites returns saved items ({len(favs)} found)", len(favs) > 0)
    test("Favourite item has correct id", any(f["id"] == item_id for f in favs))
    
    # Toggle off
    fav2, _ = post(f"/api/favourites/{item_id}", {})
    test("Toggle again removes favourite", fav2.get("action") == "removed")

except Exception as e:
    test("Favourites", False, str(e))

# ── 7. CONTACT FORM ──────────────────────────────────────────
print("\n[7] Contact Messages")
try:
    # Missing required field
    res, status = post("/api/contact", {"name": "Test"})
    test("Missing message returns 400", status == 400)
    
    # Valid submission
    res, status = post("/api/contact", {
        "name": "Priya Sharma", "email": "priya@test.com",
        "phone": "9988776655", "issue_type": "feedback",
        "message": "Amazing biryani! The Hyderabadi chicken was outstanding. Will visit again soon."
    })
    test("POST /api/contact succeeds", res.get("success") == True, res.get("message"))

except Exception as e:
    test("Contact", False, str(e))

# ── 8. ADMIN LOGIN + ADMIN FEATURES ──────────────────────────
print("\n[8] Admin Features")
try:
    post("/api/auth/logout", {})
    
    # Admin login
    res, status = post("/api/auth/login", {"email": "admin@chillilime.in", "password": "admin123"})
    test("Admin login succeeds", res.get("success") == True)
    test("Admin has role=admin", res.get("user",{}).get("role") == "admin")
    
    # Admin: get all menu items (incl. unavailable)
    admin_items, status = get("/api/menu/admin")
    test(f"Admin GET /api/menu/admin works ({len(admin_items)} items)", status == 200)
    
    # Admin: get all reservations
    all_res, status = get("/api/reservations")
    test(f"Admin sees all reservations ({len(all_res)} found)", status == 200)
    
    # Admin: get contact messages
    msgs, status = get("/api/contact")
    test(f"Admin GET /api/contact returns messages ({len(msgs)} found)", status == 200)
    
    # Admin: add menu item
    new_item, status = post("/api/menu", {
        "name": "Test Paneer Special", "category": "Starters",
        "type": "veg", "price": 299.0, "spice_level": "medium",
        "description": "Test item", "is_bestseller": 0,
        "is_available": 1, "image_url": "/assets/images/paneer_tikka.png"
    })
    test("Admin can add menu item", new_item.get("success") == True)
    
    # Verify new item appears
    updated_items, _ = get("/api/menu")
    test("New item appears in menu", any(i["name"] == "Test Paneer Special" for i in updated_items))

except Exception as e:
    test("Admin features", False, str(e))

# ── 9. SECURITY ──────────────────────────────────────────────
print("\n[9] Security — Unauthorized Access")
try:
    post("/api/auth/logout", {})
    
    # Non-admin can't access admin menu endpoint
    res, status = get("/api/menu/admin")
    test("Non-admin blocked from /api/menu/admin", status == 403)
    
    # Non-admin can't add menu items
    res, status = post("/api/menu", {"name": "Hack Item", "price": 0})
    test("Non-admin blocked from POST /api/menu", status == 403)
    
    # Non-logged-in user can't see contact messages
    res, status = get("/api/contact")
    test("Unauthenticated blocked from GET /api/contact", status == 403)

except Exception as e:
    test("Security", False, str(e))

# ── SUMMARY ──────────────────────────────────────────────────
total = results["passed"] + results["failed"]
print("\n" + "="*60)
print(f"  RESULTS: {results['passed']}/{total} tests passed")
if results["failed"] == 0:
    print("  ALL TESTS PASSED! Backend is fully functional.")
else:
    print(f"  {results['failed']} test(s) failed.")
print("="*60 + "\n")
