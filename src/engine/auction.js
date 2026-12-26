import { AUCTION_LOTS } from './catalog.js';

export class AuctionEngine {
  constructor(state) {
    this.state = state;
    this.lotIndex = 0;
    this.resetCurrentLot();
  }

  get currentLot() {
    return AUCTION_LOTS[this.lotIndex % AUCTION_LOTS.length];
  }

  resetCurrentLot() {
    const lot = this.currentLot;
    this.currentBid = lot.startingBid;
    this.highBidder = 'Fox Rival';
    this.status = 'bidding'; // 'bidding' | 'won' | 'lost'
    this.dialogue = `Fox Rival: "${lot.title} starts at $${lot.startingBid}T! Can anyone beat me?"`;
    this.alreadyOwned = this.isLotOwned(lot);
  }

  isLotOwned(lot) {
    if (this.state.wonAuctionLots.includes(lot.id)) return true;
    if (lot.kind === 'vehicle' && this.state.unlockedVehicles.includes(lot.vehicleId)) return true;
    if (lot.kind === 'property' && this.state.ownedProperties.includes(lot.propertyId)) return true;
    return false;
  }

  nextLot() {
    this.lotIndex = (this.lotIndex + 1) % AUCTION_LOTS.length;
    this.resetCurrentLot();
    return this.getSnapshot();
  }

  raiseBid(increment = 10) {
    if (this.status !== 'bidding') return this.getSnapshot();
    const safeInc = Number.isFinite(increment) && increment > 0 ? increment : 10;
    const lot = this.currentLot;
    const nextPlayerBid = this.currentBid + safeInc;
    if (nextPlayerBid > this.state.cashT) {
      this.dialogue = 'Insufficient cash balance for that bid!';
      return this.getSnapshot();
    }
    this.currentBid = nextPlayerBid;
    this.highBidder = 'Sheru Bhai';

    if (this.currentBid >= lot.maxRivalBid) {
      this._claimWin(lot, `SOLD to Sheru Bhai for $${this.currentBid}T! Fox & Sapua are speechless!`);
    } else {
      const rival = Math.random() > 0.45 ? 'Fox Rival' : 'Sapua Bhai';
      this.currentBid += Math.round(5 + Math.random() * 10);
      this.highBidder = rival;
      this.dialogue = `${rival}: "Haha! $${this.currentBid}T! Try topping that, Sheru!"`;
    }
    return this.getSnapshot();
  }

  arbanTarbanAllIn() {
    if (this.status !== 'bidding') return this.getSnapshot();
    const lot = this.currentLot;
    this.currentBid = Math.max(this.currentBid + 50, lot.maxRivalBid + 25);
    this.highBidder = 'Sheru Bhai';
    this._claimWin(
      lot,
      `ARBAN TARBAN KHARBAN! Sheru Bhai drops $${this.currentBid}T — room goes dead silent!`
    );
    return this.getSnapshot();
  }

  outbidRoar() {
    if (this.status !== 'bidding') return this.getSnapshot();
    const lot = this.currentLot;
    this.currentBid += 25;
    this.highBidder = 'Sheru Bhai';
    this._claimWin(lot, `ROAAAAR!! Both rivals run for cover! Won ${lot.title} for $${this.currentBid}T!`);
    return this.getSnapshot();
  }

  passLot() {
    if (this.status !== 'bidding') return this.getSnapshot();
    const lot = this.currentLot;
    this.status = 'lost';
    this.highBidder = 'Sapua Bhai';
    this.dialogue = `You passed! Sapua Bhai grabbed ${lot.title} for $${this.currentBid}T. Retry anytime!`;
    return this.getSnapshot();
  }

  _claimWin(lot, msg) {
    this.status = 'won';
    this.dialogue = msg;
    if (!this.state.wonAuctionLots.includes(lot.id)) {
      this.state.wonAuctionLots.push(lot.id);
    }
    if (lot.kind === 'vehicle' && !this.state.unlockedVehicles.includes(lot.vehicleId)) {
      this.state.unlockedVehicles.push(lot.vehicleId);
    }
    if (lot.kind === 'property' && !this.state.ownedProperties.includes(lot.propertyId)) {
      this.state.ownedProperties.push(lot.propertyId);
    }
    this.state.cashT = Math.max(100, +(this.state.cashT - Math.min(this.currentBid * 0.1, 15)).toFixed(1));
    this.state.fame += 6000;
    this.state.followers += 120000;
    this.alreadyOwned = true;
  }

  getSnapshot() {
    return {
      lot: this.currentLot,
      lotNumber: this.lotIndex + 1,
      totalLots: AUCTION_LOTS.length,
      currentBid: this.currentBid,
      highBidder: this.highBidder,
      status: this.status,
      dialogue: this.dialogue,
      alreadyOwned: this.alreadyOwned,
    };
  }
}
