export class EventManager {
  constructor(events) {
    this.events = new Map(events.map((e) => [e.id, e]));
    this.currentEvent = null;
    this.chosenOption = null;
    this.history = [];
  }

  reset() {
    this.currentEvent = null;
    this.chosenOption = null;
    this.history = [];
  }

  trigger(eventId) {
    const event = this.events.get(eventId);
    if (!event) {
      this.currentEvent = {
        id: 'unknown',
        title: 'Uneventful Passage',
        description: 'The expedition presses on without incident.',
        options: [
          { id: 'continue', text: 'Continue', consequences: { food: -1 }, tags: ['fast'] },
          { id: 'cautious', text: 'Proceed cautiously', consequences: {}, tags: ['safe'] },
        ],
      };
    } else {
      this.currentEvent = event;
    }
    this.chosenOption = null;
    return this.currentEvent;
  }

  resolve(option) {
    this.chosenOption = option;
    this.history.push({
      eventId: this.currentEvent.id,
      optionId: option.id,
      tags: option.tags || [],
      consequences: option.consequences || {},
    });
    return option;
  }

  getTagCount(tag) {
    return this.history.filter((h) => h.tags.includes(tag)).length;
  }

  getHistory() {
    return [...this.history];
  }
}
