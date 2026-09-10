const SECURITY_RULES=[
  {
    id:'env_access',
    pattern:/\/env|\/\.env/i,
    severity:'critical',
    message:'Attempted to access environment variables'
  },
  {
    id:'sql_injection',
    pattern:/(\bOR\b|\bAND\b|--|;|\/\*|\*\/|xp_|sp_|exec|execute|select|insert|update|delete|drop|union|script|<|>)/i,
    severity:'critical',
    message:'SQL injection or malicious code detected'
  },
  {
    id:'path_traversal',
    pattern:/\.\.\//,
    severity:'critical',
    message:'Path traversal attempt detected'
  },
  {
    id:'admin_brute_force',
    pattern:/\/admin|\/api\/admin/i,
    severity:'high',
    message:'Brute force attempt on admin endpoints'
  }
];

export class SecurityEngine{
  constructor(){
    this.requestCounts=new Map();
    this.failedAttempts=new Map();
  }
  
  checkThreat(ip,{method='GET',path='/',headers={},body=null,statusCode=200}={}){
    const threats=[];
    
    for(const rule of SECURITY_RULES){
      if(rule.pattern.test(path)||rule.pattern.test(body||'')){
        threats.push({
          rule:rule.id,
          severity:rule.severity,
          message:rule.message
        });
      }
    }
    
    const now=Date.now();
    const key=`${ip}:${Math.floor(now/1000)}`;
    const count=this.requestCounts.get(key)||0;
    this.requestCounts.set(key,count+1);
    
    if(count+1>10){
      threats.push({
        rule:'rate_limit_exceeded',
        severity:'high',
        message:`Rate limit exceeded: ${count+1} requests/sec`
      });
    }
    
    const failKey=`failed:${ip}`;
    if(statusCode>=400){
      const failures=this.failedAttempts.get(failKey)||[];
      failures.push(now);
      const recentFailures=failures.filter(t=>t>now-60000);
      this.failedAttempts.set(failKey,recentFailures);
      
      if(recentFailures.length>10){
        threats.push({
          rule:'brute_force',
          severity:'high',
          message:`${recentFailures.length} failed requests in 1 minute`
        });
      }
    }
    
    if(Math.random()<0.01){
      for(const [k] of this.requestCounts){
        if(parseInt(k.split(':')[1])<Math.floor(now/1000)-5){
          this.requestCounts.delete(k);
        }
      }
    }
    
    return threats;
  }
}

export const securityEngine=new SecurityEngine();
