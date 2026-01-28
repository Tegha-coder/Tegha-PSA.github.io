class Vehicle {
    constructor(id, make, model, year, price, mileage, color, transmission) {
        this.id = id; this.make = make; this.model = model; this.year = year;
        this.price = price; this.mileage = mileage; this.color = color;
        this.transmission = transmission; this.isFavorite = false;
    }
    getName() { return `${this.year} ${this.make} ${this.model}`; }
    getPriceStr() { return new Intl.NumberFormat('en-NG', {style: 'currency', currency: 'NGN'}).format(this.price); }
    getMileageStr() { return new Intl.NumberFormat('en-US').format(this.mileage) + ' mi'; }
    toggleFav() { this.isFavorite = !this.isFavorite; return this.isFavorite; }
}

class Sedan extends Vehicle { constructor(id, make, model, year, price, mileage, color, transmission, doors = 4, fuel = 'Gas') { super(id, make, model, year, price, mileage, color, transmission); this.doors = doors; this.fuel = fuel; this.type = 'Sedan'; } }
class SUV extends Vehicle { constructor(id, make, model, year, price, mileage, color, transmission, drive = 'AWD', roof = true) { super(id, make, model, year, price, mileage, color, transmission); this.drive = drive; this.roof = roof; this.type = 'SUV'; } }
class Truck extends Vehicle { constructor(id, make, model, year, price, mileage, color, transmission, bed = '5.5 ft', payload = 1500) { super(id, make, model, year, price, mileage, color, transmission); this.bed = bed; this.payload = payload; this.type = 'Truck'; } }
class Coupe extends Vehicle { constructor(id, make, model, year, price, mileage, color, transmission, hp = 300, top = 130) { super(id, make, model, year, price, mileage, color, transmission); this.hp = hp; this.top = top; this.type = 'Coupe'; } }

class User {
    constructor(username, email, password) { this.id = Date.now(); this.username = username; this.email = email; this.password = btoa(password); this.favorites = []; }
    verify(pwd) { return this.password === btoa(pwd); }
    addFav(v) { if (!this.favorites.find(x => x.id === v.id)) { this.favorites.push(v); v.toggleFav(); } }
    removeFav(id) { const i = this.favorites.findIndex(v => v.id === id); if (i > -1) { this.favorites[i].toggleFav(); this.favorites.splice(i, 1); } }
}

class InventoryManager {
    constructor() { this.vehicles = []; }
    add(v) { if (!this.vehicles.find(x => x.id === v.id)) this.vehicles.push(v); }
    remove(id) { this.vehicles = this.vehicles.filter(v => v.id !== id); }
    getAll() { return this.vehicles; }
    filter(c) {
        return this.vehicles.filter(v => {
            if (c.make && v.make !== c.make) return false;
            if (c.type && v.type !== c.type) return false;
            if (c.maxPrice && v.price > c.maxPrice) return false;
            if (c.year && v.year !== parseInt(c.year)) return false;
            if (c.search && !v.getName().toLowerCase().includes(c.search.toLowerCase())) return false;
            return true;
        });
    }
    getById(id) { return this.vehicles.find(v => v.id === id) || null; }
}

class SessionManager {
    constructor() { this.current = null; this.users = []; }
    register(u, e, p) {
        if (this.users.find(x => x.email === e)) return { ok: false, msg: 'Email exists' };
        const user = new User(u, e, p); this.users.push(user);
        return { ok: true, msg: 'Registered', user };
    }
    login(e, p) {
        const u = this.users.find(x => x.email === e);
        if (!u || !u.verify(p)) return { ok: false, msg: 'Invalid creds' };
        this.current = u; return { ok: true, msg: 'Logged in', user: u };
    }
    logout() { this.current = null; }
    isLoggedIn() { return this.current !== null; }
}
