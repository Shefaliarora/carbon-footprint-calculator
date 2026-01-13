# Carbon Footprint Data Collection with DynamoDB

A web application that collects user carbon footprint data and stores it in AWS DynamoDB for analysis and research purposes.

## Features

- 🌱 Interactive carbon footprint assessment
- 📊 Real-time data collection with user consent
- ☁️ AWS DynamoDB integration for scalable storage
- 📈 Community statistics and analytics
- 🔒 Privacy-focused with anonymous data collection
- 💾 Local storage fallback when AWS is unavailable

## Architecture

```
Frontend (HTML/CSS/JS) → API Gateway → Lambda Function → DynamoDB
```

## Quick Start

### 1. Local Development (No AWS Required)

```bash
# Open the application locally
open index.html
```

The app works with local storage by default. Set `API_CONFIG.useAWS = false` in `script.js`.

### 2. AWS Deployment

#### Prerequisites

- AWS CLI installed and configured
- Node.js and npm installed
- Appropriate AWS permissions for CloudFormation, Lambda, API Gateway, and DynamoDB

#### Deploy Infrastructure

```bash
# Make the deployment script executable
chmod +x deploy.sh

# Deploy to AWS
./deploy.sh
```

#### Update Frontend Configuration

After deployment, update `script.js`:

```javascript
const API_CONFIG = {
    endpoint: 'https://your-api-id.execute-api.us-east-1.amazonaws.com/dev/carbon-footprint',
    useAWS: true
};
```

## API Endpoints

### POST /carbon-footprint
Store user carbon footprint data.

**Request Body:**
```json
{
    "timestamp": "2024-01-13T10:30:00.000Z",
    "responses": {
        "transport": "car",
        "energy": "yes-frequently",
        "food": "often",
        "lifestyle": "yes-frequently"
    },
    "assessment": {
        "level": "🔥 High Impact",
        "totalScore": 20,
        "percentage": 80
    },
    "sessionId": "session_1705140600000_abc123"
}
```

### GET /carbon-footprint?action=statistics
Get aggregated statistics from all collected data.

**Response:**
```json
{
    "totalResponses": 150,
    "transportModes": {
        "car": 75,
        "public": 45,
        "bike": 20,
        "walking": 10
    },
    "energyUsage": {
        "yes-frequently": 60,
        "yes-sometimes": 50,
        "rarely": 30,
        "no": 10
    },
    "averageScore": 65,
    "impactLevels": {
        "low": 30,
        "medium": 70,
        "high": 50
    }
}
```

### GET /carbon-footprint?action=export
Export collected data for analysis.

**Query Parameters:**
- `limit`: Number of records to export (default: 100)
- `startDate`: Filter records from this date
- `endDate`: Filter records until this date

## DynamoDB Schema

### Table: CarbonFootprintData

| Attribute | Type | Description |
|-----------|------|-------------|
| id | String (PK) | Unique identifier for each response |
| timestamp | String (GSI) | ISO timestamp of submission |
| responses | Map | User's answers to the 4 questions |
| assessment | Map | Calculated impact assessment |
| userAgent | String | Browser user agent |
| ipAddress | String | User's IP address (anonymized) |
| createdAt | String | Record creation timestamp |
| ttl | Number | Time-to-live (1 year) |

## Data Privacy

- **Anonymous Collection**: No personal information is stored
- **User Consent**: Explicit opt-in required for data sharing
- **Data Retention**: Automatic deletion after 1 year (TTL)
- **Local Fallback**: Data stored locally if user declines cloud storage

## Development

### File Structure

```
├── index.html                 # Frontend interface
├── script.js                  # Frontend logic and AWS integration
├── styles.css                 # Styling
├── lambda-function.js         # AWS Lambda function
├── cloudformation-template.yaml # Infrastructure as Code
├── deploy.sh                  # Deployment script
└── README.md                  # This file
```

### Local Testing

1. Open `index.html` in a web browser
2. Complete the carbon footprint assessment
3. Check browser console for data collection logs
4. Use the data management tools to export/view collected data

### AWS Testing

1. Deploy the infrastructure using `deploy.sh`
2. Update `API_CONFIG` in `script.js` with your API endpoint
3. Set `useAWS: true`
4. Test the application and verify data appears in DynamoDB

## Monitoring and Analytics

### CloudWatch Metrics

The Lambda function automatically logs to CloudWatch:
- Request count and duration
- Error rates and types
- DynamoDB operation metrics

### Data Analysis

Export data using the management interface or API:

```bash
# Export recent data
curl "https://your-api.execute-api.us-east-1.amazonaws.com/dev/carbon-footprint?action=export&limit=1000"

# Export data from specific date range
curl "https://your-api.execute-api.us-east-1.amazonaws.com/dev/carbon-footprint?action=export&startDate=2024-01-01&endDate=2024-01-31"
```

## Cost Optimization

- **DynamoDB**: Pay-per-request pricing scales with usage
- **Lambda**: Free tier covers up to 1M requests/month
- **API Gateway**: Free tier covers up to 1M API calls/month
- **TTL**: Automatic data deletion reduces storage costs

## Security

- **CORS**: Configured for cross-origin requests
- **IAM**: Least-privilege access for Lambda function
- **Encryption**: Data encrypted at rest in DynamoDB
- **No Authentication**: Public API for research purposes

## Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure API Gateway CORS is properly configured
2. **Lambda Timeouts**: Increase timeout in CloudFormation template
3. **DynamoDB Throttling**: Consider provisioned capacity for high traffic
4. **Local Storage Full**: Clear browser data or implement rotation

### Debug Mode

Enable debug logging in `script.js`:

```javascript
const DEBUG = true;
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test locally and with AWS
5. Submit a pull request

## License

This project is open source and available under the MIT License.