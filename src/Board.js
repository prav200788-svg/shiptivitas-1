import React from 'react';
import Dragula from 'dragula';
import 'dragula/dist/dragula.css';
import Swimlane from './Swimlane';
import './Board.css';

export default class Board extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      clients: {
        backlog: [],
        inProgress: [],
        complete: [],
      }
    };
    this.swimlanes = {
      backlog: React.createRef(),
      inProgress: React.createRef(),
      complete: React.createRef(),
    };
  }

  componentDidMount() {
    this.fetchClients();

    this.drake = Dragula([
      this.swimlanes.backlog.current,
      this.swimlanes.inProgress.current,
      this.swimlanes.complete.current,
    ]);

    this.drake.on('drop', (el, target) => {
      let lane = 'backlog';
      if (target === this.swimlanes.inProgress.current) {
        lane = 'in-progress';
      } else if (target === this.swimlanes.complete.current) {
        lane = 'complete';
      }

      // Card ki ID aur nayi position (priority) nikalein
      const cardId = el.getAttribute('data-id');
      const cardsInLane = Array.from(target.children);
      const newPriority = cardsInLane.indexOf(el) + 1;

      // Dragula ke DOM change ko rok kar React state ko update karne dein
      this.drake.cancel(true);

      // Backend database mein update bhejein
      this.updateClient(cardId, lane, newPriority);
    });
  }

  fetchClients() {
    fetch('http://localhost:3001/api/v1/clients')
      .then(res => res.json())
      .then(data => {
        data.sort((a, b) => a.priority - b.priority);
        this.setState({
          clients: {
            backlog: data.filter(c => c.status === 'backlog'),
            inProgress: data.filter(c => c.status === 'in-progress'),
            complete: data.filter(c => c.status === 'complete'),
          }
        });
      })
      .catch(err => console.error('Error fetching clients:', err));
  }

  updateClient(id, status, priority) {
    fetch(`http://localhost:3001/api/v1/clients/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, priority }),
    })
      .then(res => res.json())
      .then(data => {
        data.sort((a, b) => a.priority - b.priority);
        this.setState({
          clients: {
            backlog: data.filter(c => c.status === 'backlog'),
            inProgress: data.filter(c => c.status === 'in-progress'),
            complete: data.filter(c => c.status === 'complete'),
          }
        });
      })
      .catch(err => console.error('Error updating client:', err));
  }

  componentWillUnmount() {
    if (this.drake) {
      this.drake.destroy();
    }
  }

  renderSwimlane(name, clients, ref) {
    return (
      <Swimlane name={name} clients={clients} dragulaRef={ref} />
    );
  }

  render() {
    return (
      <div className="Board">
        <div className="container-fluid">
          <div className="row">
            <div className="col-md-4">
              {this.renderSwimlane('Backlog', this.state.clients.backlog, this.swimlanes.backlog)}
            </div>
            <div className="col-md-4">
              {this.renderSwimlane('In Progress', this.state.clients.inProgress, this.swimlanes.inProgress)}
            </div>
            <div className="col-md-4">
              {this.renderSwimlane('Complete', this.state.clients.complete, this.swimlanes.complete)}
            </div>
          </div>
        </div>
      </div>
    );
  }
}
