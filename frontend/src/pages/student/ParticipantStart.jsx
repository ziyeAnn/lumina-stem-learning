import { useState } from 'react';
import PropTypes from 'prop-types';


function normalizeParticipantCode(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 40);
}


function ParticipantStart({
  onStart,
  loading
}) {
  const [participantCode, setParticipantCode] =
    useState('');
  const [message, setMessage] =
    useState('');

  const handleSubmit = async event => {
    event.preventDefault();

    const normalized =
      normalizeParticipantCode(
        participantCode
      );

    if (!normalized) {
      setMessage(
        'Please enter your participant code.'
      );
      return;
    }

    setMessage('');

    try {
      await onStart(normalized);
    } catch (error) {
      setMessage(
        error.message
        ||
        'Unable to start the study session.'
      );
    }
  };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 52px)',
        backgroundColor: '#F4F6F9',
        display: 'grid',
        placeItems: 'center',
        padding: '28px'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          padding: '32px',
          borderRadius: '18px',
          backgroundColor: '#FFFFFF',
          border: '1px solid #E3E8EF',
          boxShadow:
            '0 12px 36px rgba(23, 32, 51, 0.08)',
          color: '#172033'
        }}
      >
        <div
          style={{
            color: '#5A67D8',
            fontSize: '12px',
            fontWeight: 750,
            letterSpacing: '0.08em',
            textTransform: 'uppercase'
          }}
        >
          Study Session
        </div>

        <h1
          style={{
            margin: '8px 0',
            fontSize: '29px'
          }}
        >
          Start Learning Session
        </h1>

        <p
          style={{
            margin: '0 0 24px',
            color: '#667085',
            lineHeight: 1.6
          }}
        >
          Enter the participant code provided by the researcher.
          Please do not enter your personal email address.
        </p>

        <form onSubmit={handleSubmit}>
          <label
            style={{
              display: 'block',
              marginBottom: '7px',
              fontSize: '13px',
              fontWeight: 700
            }}
          >
            Participant Code
          </label>

          <input
            value={participantCode}
            onChange={event =>
              setParticipantCode(
                event.target.value
              )
            }
            placeholder="e.g. P001"
            autoComplete="off"
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: '10px',
              border: '1px solid #D0D5DD',
              boxSizing: 'border-box',
              fontSize: '15px'
            }}
          />

          {message && (
            <div
              style={{
                marginTop: '12px',
                color: '#B42318',
                fontSize: '13px'
              }}
            >
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              marginTop: '20px',
              padding: '12px',
              border: 'none',
              borderRadius: '10px',
              backgroundColor:
                loading
                  ? '#98A2B3'
                  : '#243B53',
              color: '#FFFFFF',
              fontWeight: 700,
              cursor:
                loading
                  ? 'not-allowed'
                  : 'pointer'
            }}
          >
            {
              loading
                ? 'Starting...'
                : 'Start Session →'
            }
          </button>
        </form>
      </div>
    </div>
  );
}


ParticipantStart.propTypes = {
  onStart: PropTypes.func.isRequired,
  loading: PropTypes.bool
};

ParticipantStart.defaultProps = {
  loading: false
};


export default ParticipantStart;
