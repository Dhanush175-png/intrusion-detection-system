"""
GeoIP Service — Maps IP addresses to geographic coordinates.
Uses simulated data for demo (replace with MaxMind GeoLite2 in production).
"""
import random
import hashlib


# Realistic city data for demo simulation
GEO_DATABASE = [
    {"country": "United States", "city": "New York", "lat": 40.7128, "lng": -74.0060},
    {"country": "United States", "city": "San Francisco", "lat": 37.7749, "lng": -122.4194},
    {"country": "United States", "city": "Chicago", "lat": 41.8781, "lng": -87.6298},
    {"country": "China", "city": "Beijing", "lat": 39.9042, "lng": 116.4074},
    {"country": "China", "city": "Shanghai", "lat": 31.2304, "lng": 121.4737},
    {"country": "Russia", "city": "Moscow", "lat": 55.7558, "lng": 37.6173},
    {"country": "Russia", "city": "St. Petersburg", "lat": 59.9343, "lng": 30.3351},
    {"country": "Germany", "city": "Berlin", "lat": 52.5200, "lng": 13.4050},
    {"country": "United Kingdom", "city": "London", "lat": 51.5074, "lng": -0.1278},
    {"country": "Brazil", "city": "São Paulo", "lat": -23.5505, "lng": -46.6333},
    {"country": "India", "city": "Mumbai", "lat": 19.0760, "lng": 72.8777},
    {"country": "India", "city": "Bangalore", "lat": 12.9716, "lng": 77.5946},
    {"country": "Japan", "city": "Tokyo", "lat": 35.6762, "lng": 139.6503},
    {"country": "South Korea", "city": "Seoul", "lat": 37.5665, "lng": 126.9780},
    {"country": "Australia", "city": "Sydney", "lat": -33.8688, "lng": 151.2093},
    {"country": "Nigeria", "city": "Lagos", "lat": 6.5244, "lng": 3.3792},
    {"country": "Iran", "city": "Tehran", "lat": 35.6892, "lng": 51.3890},
    {"country": "France", "city": "Paris", "lat": 48.8566, "lng": 2.3522},
    {"country": "Netherlands", "city": "Amsterdam", "lat": 52.3676, "lng": 4.9041},
    {"country": "Canada", "city": "Toronto", "lat": 43.6532, "lng": -79.3832},
    {"country": "Ukraine", "city": "Kyiv", "lat": 50.4501, "lng": 30.5234},
    {"country": "Romania", "city": "Bucharest", "lat": 44.4268, "lng": 26.1025},
    {"country": "Vietnam", "city": "Ho Chi Minh City", "lat": 10.8231, "lng": 106.6297},
    {"country": "Indonesia", "city": "Jakarta", "lat": -6.2088, "lng": 106.8456},
]


def generate_random_ip():
    """Generate a realistic-looking random public IP address."""
    # Avoid private ranges
    first_octet = random.choice([i for i in range(1, 224) if i not in [10, 127, 172, 192]])
    return f"{first_octet}.{random.randint(0,255)}.{random.randint(0,255)}.{random.randint(1,254)}"


def lookup_ip(ip_address):
    """
    Look up geographic information for an IP address.

    In production, replace this with MaxMind GeoLite2:
        import geoip2.database
        reader = geoip2.database.Reader('GeoLite2-City.mmdb')
        response = reader.city(ip_address)
    """
    if not ip_address or ip_address in ["0.0.0.0", "127.0.0.1", "localhost"]:
        return {
            "country": "Local",
            "city": "Localhost",
            "latitude": 0,
            "longitude": 0,
        }

    # Use IP hash for consistent mapping (same IP → same location)
    ip_hash = int(hashlib.md5(ip_address.encode()).hexdigest(), 16)
    index = ip_hash % len(GEO_DATABASE)
    geo = GEO_DATABASE[index]

    # Add small random offset so markers don't overlap exactly
    lat_offset = (ip_hash % 100) / 1000.0 - 0.05
    lng_offset = (ip_hash % 73) / 1000.0 - 0.035

    return {
        "country": geo["country"],
        "city": geo["city"],
        "latitude": geo["lat"] + lat_offset,
        "longitude": geo["lng"] + lng_offset,
    }
