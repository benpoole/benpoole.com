import java.security.Security;
import java.util.Set;

/**
* Some example providers - include the one(s) you have on your
* system; or just leave out entirely to get the Sun defaults
*
*/
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import com.ibm.crypto.provider.IBMJCE;


public class TestCiphers
{
	public static void main(String args[])
	{
		try
		{
			/**
			* Add this line back if you have the
			* BC packages, and you should get a lot
			* more than the default ciphers to play with!
			*
			*/
			//Security.addProvider(new BouncyCastleProvider());
			Security.addProvider(new IBMJCE());
			Set cipherList = Security.getAlgorithms("Cipher");
			Object[] arrayCiphers = cipherList.toArray();
			int j = arrayCiphers.length;
			System.out.println("There are " + j + " ciphers in total");
			for (int i = 0; i < j; i++) {
				System.out.println(arrayCiphers[i]);
			}
		} catch(Exception e) {
			System.err.println("Exception: " + e.getMessage());
		}
	}
}